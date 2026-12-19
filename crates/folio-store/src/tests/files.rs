use crate::files::{clean_mime, clean_name, extension_of, kind_of};

#[test]
fn cleans_names() {
    assert_eq!(clean_name("../../etc/passwd"), "....etcpasswd");
    assert_eq!(clean_name("a\\b\u{0}c\n.txt"), "abc.txt");
    assert_eq!(clean_name("   "), "file");
    assert_eq!(clean_name(&"n".repeat(300)).chars().count(), 200);
    assert_eq!(clean_name(" রিপোর্ট.pdf "), "রিপোর্ট.pdf");
}

#[test]
fn picks_extension() {
    assert_eq!(extension_of("Photo.JPG"), "jpg");
    assert_eq!(extension_of("archive.tar.gz"), "gz");
    assert_eq!(extension_of("noext"), "bin");
    assert_eq!(extension_of("weird.toolongext"), "bin");
    assert_eq!(extension_of("bad.p-g"), "bin");
    assert_eq!(extension_of("dot."), "bin");
    assert_eq!(extension_of("x.পিডিএফ"), "bin");
}

#[test]
fn picks_kind() {
    for ext in ["png", "jpg", "jpeg", "gif", "webp"] {
        assert_eq!(kind_of(ext), "image");
    }
    assert_eq!(kind_of("svg"), "other");
    assert_eq!(kind_of("pdf"), "pdf");
    for ext in ["xlsx", "xls", "csv", "ods"] {
        assert_eq!(kind_of(ext), "sheet");
    }
    assert_eq!(kind_of("docx"), "doc");
    assert_eq!(kind_of("bin"), "other");
}

#[test]
fn cleans_mime() {
    assert_eq!(clean_mime("image/png"), "image/png");
    assert_eq!(clean_mime("application/vnd.ms-excel"), "application/vnd.ms-excel");
    assert_eq!(clean_mime(""), "application/octet-stream");
    assert_eq!(clean_mime("text/html; charset=utf-8"), "application/octet-stream");
    assert_eq!(clean_mime("image/png\r\nX: y"), "application/octet-stream");
    assert_eq!(clean_mime("a/b/c"), "application/octet-stream");
    assert_eq!(clean_mime("/png"), "application/octet-stream");
}
