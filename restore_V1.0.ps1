$backup = "d:\tra_项目文件\firegame_V1.0_backup"
$target = "d:\tra_项目文件\firegame"

Write-Host "=== 回滚至 V1.0 ===" -ForegroundColor Yellow
Write-Host "来源: $backup"
Write-Host "目标: $target"

if (-not (Test-Path $backup)) {
    Write-Host "错误: 备份目录 $backup 不存在！" -ForegroundColor Red
    exit 1
}

Stop-Process -Name "node" -Force -ErrorAction SilentlyContinue

Remove-Item -Path "$target\src" -Recurse -Force -ErrorAction SilentlyContinue
Copy-Item -Path "$backup\src" -Destination "$target\src" -Recurse -Force

Copy-Item -Path "$backup\index.html" -Destination "$target\index.html" -Force
Copy-Item -Path "$backup\package.json" -Destination "$target\package.json" -Force

Remove-Item -Path "$target\node_modules\.vite" -Recurse -Force -ErrorAction SilentlyContinue

Write-Host "回滚完成！运行 npm run dev 启动服务器。" -ForegroundColor Green
