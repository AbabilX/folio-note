use crate::process::{ChildProcess, LaunchSpec};
use serde_json::{Value, json};
use std::collections::HashMap;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex, mpsc};
use std::time::Duration;

#[derive(Clone, Debug, PartialEq)]
pub struct RpcError {
    pub code: i64,
    pub message: String,
}

impl RpcError {
    pub fn plain(message: impl Into<String>) -> Self {
        Self { code: 0, message: message.into() }
    }
}

pub enum Incoming {
    Notification { method: String, params: Value },
    Request { id: Value, method: String, params: Value },
    Flush(mpsc::Sender<()>),
    Closed(String),
}

pub struct PendingCall {
    id: u64,
    method: String,
    receiver: mpsc::Receiver<Result<Value, RpcError>>,
}

type Pending = Arc<Mutex<HashMap<u64, mpsc::Sender<Result<Value, RpcError>>>>>;

pub struct RpcProcess {
    process: ChildProcess,
    next_id: AtomicU64,
    pending: Pending,
    incoming_tx: mpsc::Sender<Incoming>,
}

impl RpcProcess {
    pub fn spawn(spec: &LaunchSpec) -> Result<(Arc<Self>, mpsc::Receiver<Incoming>), String> {
        let (process, lines) = ChildProcess::spawn(spec)?;
        let pending: Pending = Arc::default();
        let (sender, receiver) = mpsc::channel();
        let rpc = Arc::new(Self { process, next_id: AtomicU64::new(1), pending: pending.clone(), incoming_tx: sender.clone() });
        let tail = rpc.process.stderr_tail();
        std::thread::spawn(move || {
            for line in lines {
                if let Some(incoming) = route(&line, &pending) {
                    let _ = sender.send(incoming);
                }
            }
            let why = last_line(&tail.lock().map(|text| text.clone()).unwrap_or_default());
            for (_, waiter) in pending.lock().map(|mut map| std::mem::take(&mut *map)).unwrap_or_default() {
                let _ = waiter.send(Err(RpcError::plain(format!("The agent stopped. {why}").trim().to_string())));
            }
            let _ = sender.send(Incoming::Closed(why));
        });
        Ok((rpc, receiver))
    }

    pub fn call(&self, method: &str, params: Value, timeout: Option<Duration>) -> Result<Value, RpcError> {
        let pending = self.send_request(method, params)?;
        self.wait(pending, timeout)
    }

    pub fn send_request(&self, method: &str, params: Value) -> Result<PendingCall, RpcError> {
        let id = self.next_id.fetch_add(1, Ordering::SeqCst);
        let (sender, receiver) = mpsc::channel();
        self.pending.lock().map_err(|_| RpcError::plain("busy"))?.insert(id, sender);
        let message = json!({ "jsonrpc": "2.0", "id": id, "method": method, "params": params });
        if let Err(error) = self.process.write_line(&message.to_string()) {
            self.forget(id);
            return Err(RpcError::plain(error));
        }
        Ok(PendingCall { id, method: method.to_string(), receiver })
    }

    pub fn wait(&self, call: PendingCall, timeout: Option<Duration>) -> Result<Value, RpcError> {
        let method = &call.method;
        let answer = match timeout {
            Some(limit) => call.receiver.recv_timeout(limit).map_err(|_| RpcError::plain(format!("{method}: no answer in {}s", limit.as_secs()))),
            None => call.receiver.recv().map_err(|_| RpcError::plain(format!("{method}: the agent stopped"))),
        };
        self.forget(call.id);
        answer?
    }

    pub fn notify(&self, method: &str, params: Value) -> Result<(), String> {
        self.process.write_line(&json!({ "jsonrpc": "2.0", "method": method, "params": params }).to_string())
    }

    pub fn respond(&self, id: &Value, result: Value) -> Result<(), String> {
        self.process.write_line(&json!({ "jsonrpc": "2.0", "id": id, "result": result }).to_string())
    }

    pub fn respond_error(&self, id: &Value, message: &str) -> Result<(), String> {
        let error = json!({ "code": -32603, "message": message });
        self.process.write_line(&json!({ "jsonrpc": "2.0", "id": id, "error": error }).to_string())
    }

    pub fn stop(&self) {
        self.process.kill();
    }

    pub fn drain_incoming(&self) {
        let (done_tx, done_rx) = mpsc::channel();
        if self.incoming_tx.send(Incoming::Flush(done_tx)).is_ok() {
            let _ = done_rx.recv_timeout(Duration::from_secs(2));
        }
    }

    fn forget(&self, id: u64) {
        if let Ok(mut map) = self.pending.lock() {
            map.remove(&id);
        }
    }
}

fn route(line: &str, pending: &Pending) -> Option<Incoming> {
    let message: Value = serde_json::from_str(line).ok()?;
    let method = message["method"].as_str().map(str::to_string);
    match (method, message.get("id").cloned()) {
        (Some(method), Some(id)) if !id.is_null() => Some(Incoming::Request { id, method, params: message["params"].clone() }),
        (Some(method), _) => Some(Incoming::Notification { method, params: message["params"].clone() }),
        (None, Some(id)) => {
            let waiter = pending.lock().ok()?.remove(&id.as_u64()?)?;
            let answer = match message.get("error") {
                Some(error) => Err(RpcError {
                    code: error["code"].as_i64().unwrap_or(0),
                    message: error["message"].as_str().unwrap_or("error").to_string(),
                }),
                None => Ok(message.get("result").cloned().unwrap_or(Value::Null)),
            };
            let _ = waiter.send(answer);
            None
        }
        (None, None) => None,
    }
}

pub fn last_line(text: &str) -> String {
    let line = text.lines().map(str::trim).filter(|line| !line.is_empty()).next_back().unwrap_or("");
    line.chars().take(300).collect()
}
