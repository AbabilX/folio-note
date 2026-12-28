use super::{PictureType, PieceReader, clean, exif, total_size};
use std::io::Read;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicUsize, Ordering};

const SAMPLES: [(&str, PictureType); 3] = [("camera.jpg", PictureType::Jpeg), ("camera.png", PictureType::Png), ("camera.webp", PictureType::Webp)];

fn sample(name: &str) -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/samples").join(name)
}

fn temp_file(bytes: &[u8]) -> PathBuf {
    static NEXT: AtomicUsize = AtomicUsize::new(0);
    let path = std::env::temp_dir().join(format!("folio-share-clean-{}-{}", std::process::id(), NEXT.fetch_add(1, Ordering::SeqCst)));
    std::fs::write(&path, bytes).unwrap();
    path
}

fn cleaned(path: &Path, kind: PictureType) -> Option<Vec<u8>> {
    let pieces = clean(path, kind).unwrap()?;
    let mut bytes = Vec::new();
    PieceReader::open(path, &pieces).unwrap().read_to_end(&mut bytes).unwrap();
    assert_eq!(bytes.len() as u64, total_size(&pieces));
    Some(bytes)
}

fn cleaned_bytes(bytes: &[u8], kind: PictureType) -> Option<Vec<u8>> {
    let path = temp_file(bytes);
    let result = cleaned(&path, kind);
    std::fs::remove_file(path).unwrap();
    result
}

fn holds(bytes: &[u8], part: &[u8]) -> bool {
    bytes.windows(part.len()).any(|window| window == part)
}

fn count(bytes: &[u8], part: &[u8]) -> usize {
    bytes.windows(part.len()).filter(|window| *window == part).count()
}

#[test]
fn the_place_and_the_camera_are_gone_and_the_way_up_stays() {
    for (name, kind) in SAMPLES {
        let before = std::fs::read(sample(name)).unwrap();
        assert!(count(&before, b"SECRET") >= 2, "{name}: the sample hides nothing");
        assert_eq!(PictureType::of(&sample(name)).unwrap(), Some(kind));
        let after = cleaned(&sample(name), kind).unwrap();
        assert!(!holds(&after, b"SECRET"), "{name}");
        let tiff = exif::only_orientation(6).unwrap();
        assert_eq!(count(&after, &tiff), 1, "{name}: the way up is lost");
        assert_eq!(count(&after, b"II*\0") + count(&after, b"MM\0*"), 1, "{name}: more hidden data is left");
        assert_eq!(std::fs::read(sample(name)).unwrap(), before, "{name}: the original changed");
        assert_eq!(cleaned_bytes(&after, kind).as_deref(), Some(after.as_slice()), "{name}: cleaning twice changes it");
    }
}

#[test]
fn the_pixels_and_the_colour_profile_are_the_same_bytes() {
    let jpeg = std::fs::read(sample("camera.jpg")).unwrap();
    let scan = jpeg.windows(2).position(|pair| pair == [0xff, 0xda]).unwrap();
    let end = scan + jpeg[scan..].windows(2).position(|pair| pair == [0xff, 0xd9]).unwrap() + 2;
    let after = cleaned(&sample("camera.jpg"), PictureType::Jpeg).unwrap();
    assert!(after.ends_with(&jpeg[scan..end]));
    assert!(holds(&after, b"ICC_PROFILE\0"));

    let png = std::fs::read(sample("camera.png")).unwrap();
    let start = png.windows(4).position(|name| name == b"IDAT").unwrap() - 4;
    let length = u32::from_be_bytes(png[start..start + 4].try_into().unwrap()) as usize + 12;
    assert!(holds(&cleaned(&sample("camera.png"), PictureType::Png).unwrap(), &png[start..start + length]));

    let webp = std::fs::read(sample("camera.webp")).unwrap();
    let start = webp.windows(4).position(|name| name == b"VP8 ").unwrap();
    let length = u32::from_le_bytes(webp[start + 4..start + 8].try_into().unwrap()) as usize + 8;
    let after = cleaned(&sample("camera.webp"), PictureType::Webp).unwrap();
    assert!(holds(&after, &webp[start..start + length]));
    assert_eq!(u32::from_le_bytes(after[4..8].try_into().unwrap()) as usize, after.len() - 8);
    assert_eq!(after[20], 0x08, "the flags do not match what is inside");
}

#[test]
fn an_upright_picture_gets_no_hidden_data_at_all() {
    for (name, kind) in SAMPLES {
        let mut bytes = std::fs::read(sample(name)).unwrap();
        for at in 0..bytes.len() - 12 {
            if bytes[at..].starts_with(&[0x12, 0x01, 3, 0]) {
                bytes[at + 8] = 1;
            } else if bytes[at..].starts_with(&[0x01, 0x12, 0, 3]) {
                bytes[at + 9] = 1;
            }
        }
        let after = cleaned_bytes(&bytes, kind).unwrap();
        assert!(!holds(&after, b"II*\0") && !holds(&after, b"MM\0*"), "{name}");
    }
}

#[test]
fn a_file_that_is_not_what_it_says_is_not_a_picture() {
    let jpeg = std::fs::read(sample("camera.jpg")).unwrap();
    assert_eq!(cleaned_bytes(b"\xff\xd8\xff<script>", PictureType::Jpeg), None);
    assert_eq!(cleaned_bytes(b"\xff\xd8\xff\xd9", PictureType::Jpeg), None);
    assert_eq!(cleaned_bytes(b"\x89PNG\r\n\x1a\n", PictureType::Png), None);
    assert_eq!(cleaned_bytes(b"RIFF\xff\xff\xff\xffWEBP", PictureType::Webp), None);
    assert_eq!(cleaned_bytes(&jpeg, PictureType::Png), None);
    assert_eq!(cleaned_bytes(b"", PictureType::Jpeg), None);
}

#[test]
fn broken_files_never_stop_the_app() {
    for (name, kind) in SAMPLES {
        let bytes = std::fs::read(sample(name)).unwrap();
        for at in 0..bytes.len() {
            cleaned_bytes(&bytes[..at], kind);
            for value in [0, 0x7f, 0xff] {
                let mut broken = bytes.clone();
                broken[at] = value;
                cleaned_bytes(&broken, kind);
            }
        }
    }
}

#[test]
fn a_wrong_way_up_counts_as_upright() {
    for bytes in [&b""[..], b"II*\0", b"II*\0\xff\xff\xff\xff", b"II*\0\x08\0\0\0\xff\xff", b"XX*\0\x08\0\0\0\0\0"] {
        assert_eq!(exif::orientation(bytes), 1);
    }
    for way in 2..=8 {
        assert_eq!(exif::orientation(&exif::only_orientation(way).unwrap()), way);
    }
}
