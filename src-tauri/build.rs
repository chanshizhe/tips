fn main() {
    // Try to build with Windows resources, but don't fail if it doesn't work
    // This is useful for development environments without full Windows SDK
    match std::panic::catch_unwind(|| {
        tauri_build::build()
    }) {
        Ok(_) => {}
        Err(_) => {
            println!("cargo:warning=Windows resource compilation failed, continuing without it");
            // Continue without Windows resources
        }
    }
}
