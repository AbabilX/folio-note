//! The system's own printing, into a file and without any dialog.
use std::path::Path;
use tauri::WebviewWindow;

const NOT_PRINTED: &str = "the system could not print the page";

pub fn print_to_file(window: &WebviewWindow, file: &Path) -> Result<(), String> {
    let path = file.to_string_lossy().into_owned();
    window.with_webview(move |webview| start(&webview, &path)).map_err(|_| NOT_PRINTED.to_string())
}

/// Runs on the main thread. When it fails no file appears and the maker says so.
#[cfg(target_os = "macos")]
fn start(webview: &tauri::webview::PlatformWebview, path: &str) {
    use objc2::AnyThread;
    use objc2_app_kit::{NSPrintInfo, NSPrintJobSavingURL, NSPrintSaveJob};
    use objc2_foundation::{NSSize, NSString, NSURL};
    use objc2_web_kit::WKWebView;

    /// A4 in points.
    const PAPER: NSSize = NSSize { width: 595.28, height: 841.89 };

    // SAFETY: Tauri hands out the live WKWebView of this window on the main
    // thread, and the saving key takes an NSURL.
    unsafe {
        let view = &*webview.inner().cast::<WKWebView>();
        let Some(view_window) = view.window() else { return };
        let info = NSPrintInfo::init(NSPrintInfo::alloc());
        info.setPaperSize(PAPER);
        for set_margin in [NSPrintInfo::setTopMargin, NSPrintInfo::setBottomMargin, NSPrintInfo::setLeftMargin, NSPrintInfo::setRightMargin] {
            set_margin(&info, 0.0);
        }
        info.setJobDisposition(NSPrintSaveJob);
        info.dictionary().insert(NSPrintJobSavingURL, &NSURL::fileURLWithPath(&NSString::from_str(path)));
        let operation = view.printOperationWithPrintInfo(&info);
        operation.setShowsPrintPanel(false);
        operation.setShowsProgressPanel(false);
        if let Some(paper) = operation.view() {
            paper.setFrame(view.bounds());
        }
        operation.runOperationModalForWindow_delegate_didRunSelector_contextInfo(&view_window, None, None, std::ptr::null_mut());
    }
}

#[cfg(windows)]
fn start(webview: &tauri::webview::PlatformWebview, path: &str) {
    use webview2_com::Microsoft::Web::WebView2::Win32::ICoreWebView2_7;
    use webview2_com::PrintToPdfCompletedHandler;
    use windows::core::{HSTRING, Interface};

    // SAFETY: Tauri hands out the live WebView2 controller on its own thread.
    unsafe {
        let Ok(view) = webview.controller().CoreWebView2().and_then(|view| view.cast::<ICoreWebView2_7>()) else { return };
        let done = PrintToPdfCompletedHandler::create(Box::new(|_, _| Ok(())));
        let _ = view.PrintToPdf(&HSTRING::from(path), None, &done);
    }
}

#[cfg(not(any(target_os = "macos", windows)))]
fn start(_webview: &tauri::webview::PlatformWebview, _path: &str) {}
