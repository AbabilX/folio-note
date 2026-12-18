#[cfg(target_os = "macos")]
pub fn ask_device_owner() -> Result<bool, String> {
    use block2::RcBlock;
    use objc2::runtime::Bool;
    use objc2_foundation::{NSError, NSString};
    use objc2_local_authentication::{LAContext, LAPolicy};
    use std::sync::mpsc;
    use std::time::Duration;

    let (sender, receiver) = mpsc::channel::<bool>();
    let context = unsafe { LAContext::new() };
    let policy = LAPolicy::DeviceOwnerAuthentication;
    if unsafe { context.canEvaluatePolicy_error(policy) }.is_err() {
        return Err("this Mac cannot check your password or Touch ID".to_string());
    }
    let reason = NSString::from_str("unlock Folio Note");
    let reply = RcBlock::new(move |success: Bool, _error: *mut NSError| {
        let _ = sender.send(success.as_bool());
    });
    unsafe { context.evaluatePolicy_localizedReason_reply(policy, &reason, &reply) };
    let answer = receiver.recv_timeout(Duration::from_secs(180)).unwrap_or(false);
    drop(context);
    Ok(answer)
}

#[cfg(not(target_os = "macos"))]
pub fn ask_device_owner() -> Result<bool, String> {
    Err("only available on macOS".to_string())
}
