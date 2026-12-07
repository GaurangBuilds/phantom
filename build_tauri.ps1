# Build Tauri app with Visual Studio Developer Command Prompt environment

# Import Visual Studio environment
& "C:\Program Files\Microsoft Visual Studio\18\Community\VC\Auxiliary\Build\vcvarsall.bat" x64

# Change to project directory
Set-Location "C:\Users\gaurang\OneDrive\Desktop\local websocket\src-tauri"

# Install tauri-cli
Write-Host "Installing tauri-cli..."
cargo install tauri-cli --locked

# Build the app
Write-Host "Building Tauri app..."
cargo tauri build

Write-Host "Build complete!"