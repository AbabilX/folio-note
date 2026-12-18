use super::app_bundle::{backup_path, bundle_from_exe};
use std::path::Path;
use std::process::Command;

const APP_NAME: &str = "Folio Note-beta.app";

fn run(program: &str, args: &[&Path]) -> Result<(), String> {
    let status = Command::new(program).args(args).status().map_err(|error| error.to_string())?;
    if status.success() { Ok(()) } else { Err(format!("{program} failed")) }
}

pub fn replace_running_app(archive: &Path, work_dir: &Path) -> Result<(), String> {
    let exe = std::env::current_exe().map_err(|error| error.to_string())?;
    let bundle = bundle_from_exe(&exe).ok_or("updates install only into the installed app")?;
    let backup = backup_path(&bundle).ok_or("could not name the backup")?;
    let unpacked = work_dir.join("unpacked");
    std::fs::create_dir_all(&unpacked).map_err(|error| error.to_string())?;
    if archive.to_string_lossy().ends_with(".tar.gz") {
        run("/usr/bin/tar", &[Path::new("-xzf"), archive, Path::new("-C"), &unpacked])?;
    } else {
        run("/usr/bin/ditto", &[Path::new("-x"), Path::new("-k"), archive, &unpacked])?;
    }
    let new_bundle = unpacked.join(APP_NAME);
    if !new_bundle.join("Contents/MacOS").is_dir() {
        return Err(format!("the download does not contain {APP_NAME}"));
    }
    if backup.exists() {
        std::fs::remove_dir_all(&backup).map_err(|error| error.to_string())?;
    }
    std::fs::rename(&bundle, &backup).map_err(|_| "no permission to replace the app".to_string())?;
    if let Err(error) = run("/usr/bin/ditto", &[&new_bundle, &bundle]) {
        let _ = std::fs::remove_dir_all(&bundle);
        let _ = std::fs::rename(&backup, &bundle);
        return Err(error);
    }
    let _ = run("/usr/bin/xattr", &[Path::new("-dr"), Path::new("com.apple.quarantine"), &bundle]);
    let _ = std::fs::remove_dir_all(&backup);
    Ok(())
}
