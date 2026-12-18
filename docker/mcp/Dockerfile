FROM rust:1-bookworm AS build
WORKDIR /folio
COPY Cargo.toml Cargo.lock ./
COPY crates crates
COPY src-tauri/Cargo.toml src-tauri/Cargo.toml
RUN mkdir -p src-tauri/src && echo "fn main() {}" > src-tauri/src/main.rs && touch src-tauri/src/lib.rs
RUN cargo test --release -p folio-store -p folio-markdown -p folio-mcp -p folio-mcp-load
RUN cargo build --release -p folio-mcp -p folio-mcp-load

FROM debian:bookworm-slim
COPY --from=build /folio/target/release/folio-mcp /usr/local/bin/folio-mcp
COPY --from=build /folio/target/release/folio-mcp-load /usr/local/bin/folio-mcp-load
ENTRYPOINT ["folio-mcp-load", "--binary", "/usr/local/bin/folio-mcp"]
CMD ["--agents", "50", "--pages", "20"]
