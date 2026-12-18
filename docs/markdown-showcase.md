এই পাতায় Folio Note-এর সব markdown স্টাইল একসাথে দেখানো হয়েছে। This page shows every markdown style Folio Note supports.

# Heading 1 — শিরোনাম ১

## Heading 2 — শিরোনাম ২

### Heading 3 — শিরোনাম ৩

## Inline styles

এটি **bold (গাঢ়)**, *italic (বাঁকা)*, ~~strike (কাটা)~~, `inline code`, ==highlight (হাইলাইট)==, <u>underline (দাগ)</u> এবং একটি [link](https://example.com) সহ অনুচ্ছেদ। This is a paragraph with all of them.

প্রথম লাইন, এখানে লাইন ভাঙছে\
second line after a hard break.

## Lists

- বাজার করা / Shopping
  - ফল / Fruit
    - আম / Mango
    - কলা / Banana
  - সবজি / Vegetables
- পড়াশোনা / Study

3. তৃতীয় ধাপ / Third step
4. চতুর্থ ধাপ / Fourth step
5. পঞ্চম ধাপ / Fifth step

## Task list

- [x] নোট লেখা শেষ / Write the notes
- [ ] রিভিউ করা / Review them
  - [x] বানান দেখা / Check spelling
  - [ ] ছবি যোগ করা / Add images
- [ ] প্রকাশ করা / Publish

## Blockquote

> প্রথম অনুচ্ছেদ: যে শেখে সে এগিয়ে যায়।
>
> Second paragraph: those who learn keep moving forward.

## Callout

> 💡 টিপ: Folio Note সম্পূর্ণ অফলাইনে কাজ করে। Tip: Folio Note works fully offline.

## Code blocks

```rust
fn main() {
    let name = "Folio Note";
    println!("Hello, {name}!");
}
```

```typescript
const greet = (name: string): string => `Hello, ${name}!`;
console.log(greet("Folio Note"));
```

```bash
cargo build --release -p cairn-mcp
echo "done"
```

---

## Table

| Left (বাম) | Center (মাঝ) | Right (ডান) |
| :--- | :---: | ---: |
| আম | ১০ | ৳ ১২০ |
| কলা | ২৫ | ৳ ৬০ |
| Apple | 7 | ৳ 300 |

## Escaped characters

\* \_ \# \[ \] \` \|

## বাংলা অনুচ্ছেদ

বাংলা লেখা — যুক্তাক্ষর যেমন ক্ষ, ঞ্জ, স্ত্র, ন্দ্র যেন ঠিক দেখায়। রবীন্দ্রনাথ ঠাকুরের গল্পে ছন্দ, বিজ্ঞানের সূত্র, আর সন্ধ্যার আকাশ — সবকিছু একসাথে সুন্দর হয়ে ওঠে। অক্ষর, কর্ম, যুদ্ধ, বিদ্যুৎ, শ্রদ্ধা, উজ্জ্বল।

## Emoji

😀 🎉 📝 🚀 🌿 ❤️ ✅ 🇧🇩
