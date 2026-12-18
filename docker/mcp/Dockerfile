FROM rust:1-bookworm AS build
WORKDIR /cairn
COPY Cargo.toml Cargo.lock ./
COPY crates crates
COPY src-tauri/Cargo.toml src-tauri/Cargo.toml
RUN mkdir -p src-tauri/src && echo "fn main() {}" > src-tauri/src/main.rs && touch src-tauri/src/lib.rs
RUN cargo test --release -p cairn-store -p cairn-markdown -p cairn-mcp -p cairn-mcp-load
RUN cargo build --release -p cairn-mcp -p cairn-mcp-load

FROM debian:bookworm-slim
COPY --from=build /cairn/target/release/cairn-mcp /usr/local/bin/cairn-mcp
COPY --from=build /cairn/target/release/cairn-mcp-load /usr/local/bin/cairn-mcp-load
ENTRYPOINT ["cairn-mcp-load", "--binary", "/usr/local/bin/cairn-mcp"]
CMD ["--agents", "50", "--pages", "20"]
