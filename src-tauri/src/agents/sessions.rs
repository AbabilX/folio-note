use cairn_agent_protocol::{Agent, AgentEvent, EventSink};
use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use tauri::ipc::Channel;

pub type ChannelSlot = Arc<Mutex<Option<Channel<AgentEvent>>>>;

pub struct SessionEntry {
    pub agent: Arc<dyn Agent>,
    pub channel: ChannelSlot,
}

#[derive(Default)]
pub struct AgentSessions(Mutex<HashMap<String, Arc<SessionEntry>>>);

impl AgentSessions {
    pub fn get(&self, thread_id: &str) -> Result<Arc<SessionEntry>, String> {
        let map = self.0.lock().map_err(|_| "busy, try again".to_string())?;
        map.get(thread_id).cloned().ok_or_else(|| "This thread has no running agent. Start it first.".into())
    }

    pub fn insert(&self, thread_id: &str, entry: SessionEntry) {
        if let Some(old) = self.0.lock().ok().and_then(|mut map| map.insert(thread_id.to_string(), Arc::new(entry))) {
            old.agent.shutdown();
        }
    }

    pub fn close(&self, thread_id: &str) {
        if let Some(old) = self.0.lock().ok().and_then(|mut map| map.remove(thread_id)) {
            old.agent.shutdown();
        }
    }

    pub fn close_all(&self) {
        let all: Vec<Arc<SessionEntry>> = self.0.lock().map(|mut map| map.drain().map(|(_, entry)| entry).collect()).unwrap_or_default();
        for entry in all {
            entry.agent.shutdown();
        }
    }
}

pub fn channel_sink(slot: &ChannelSlot) -> EventSink {
    let slot = slot.clone();
    Arc::new(move |event| {
        if let Some(channel) = slot.lock().ok().and_then(|channel| channel.clone()) {
            let _ = channel.send(event);
        }
    })
}

pub fn replace_channel(slot: &ChannelSlot, channel: Channel<AgentEvent>) {
    if let Ok(mut current) = slot.lock() {
        *current = Some(channel);
    }
}
