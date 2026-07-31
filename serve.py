#!/usr/bin/env python3
"""
WorldviewAssistance 静态服务器
用于运行 Next.js 静态导出后的文件（out/ 目录）

用法:
    python serve.py              # 默认 3000 端口
    python serve.py 8080         # 指定端口
    python serve.py 8080 ./out   # 指定端口和目录
"""

import sys
import os
import http.server
import socketserver
import functools

# 默认配置
DEFAULT_PORT = 3000
DEFAULT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "frontend", "out")


class SPARequestHandler(http.server.SimpleHTTPRequestHandler):
    """支持 Next.js 静态导出的路由回退"""

    def do_GET(self):
        # 规范化路径
        path = self.path.split("?")[0].split("#")[0]

        # 映射到文件系统路径
        # Next.js trailingSlash: true 导出为 /route/index.html
        fs_path = os.path.normpath(os.path.join(self.directory, path.lstrip("/")))

        # 如果路径对应一个目录，尝试加载 index.html
        if os.path.isdir(fs_path):
            index_file = os.path.join(fs_path, "index.html")
            if os.path.isfile(index_file):
                self._serve_file(index_file)
                return
        # 如果路径对应一个文件，直接加载
        elif os.path.isfile(fs_path):
            self._serve_file(fs_path)
            return

        # 404 回退
        not_found_file = os.path.join(self.directory, "404.html")
        if os.path.isfile(not_found_file):
            self.send_response(404)
            self._serve_file(not_found_file)
        else:
            self.send_error(404, "Not Found")

    def _serve_file(self, filepath):
        """发送文件内容"""
        try:
            with open(filepath, "rb") as f:
                content = f.read()
            self.send_response(200)
            # 根据扩展名设置 Content-Type
            ext = os.path.splitext(filepath)[1].lower()
            content_types = {
                ".html": "text/html; charset=utf-8",
                ".css": "text/css; charset=utf-8",
                ".js": "application/javascript; charset=utf-8",
                ".json": "application/json; charset=utf-8",
                ".svg": "image/svg+xml",
                ".ico": "image/x-icon",
                ".png": "image/png",
                ".jpg": "image/jpeg",
                ".woff": "font/woff",
                ".woff2": "font/woff2",
                ".txt": "text/plain; charset=utf-8",
            }
            self.send_header("Content-Type", content_types.get(ext, "application/octet-stream"))
            self.send_header("Content-Length", str(len(content)))
            self.end_headers()
            self.wfile.write(content)
        except Exception as e:
            self.send_error(500, f"Internal Server Error: {e}")

    def log_message(self, format, *args):
        """简化日志输出"""
        sys.stderr.write(f"[{self.log_date_time_string()}] {format % args}\n")


def main():
    port = DEFAULT_PORT
    directory = DEFAULT_DIR

    # 解析命令行参数
    args = sys.argv[1:]
    if len(args) >= 1:
        port = int(args[0])
    if len(args) >= 2:
        directory = os.path.abspath(args[1])

    # 检查目录是否存在
    if not os.path.isdir(directory):
        print(f"错误: 目录不存在: {directory}")
        print("请先运行打包: cd frontend && npx next build --webpack")
        sys.exit(1)

    # 检查 index.html 是否存在
    index_path = os.path.join(directory, "index.html")
    if not os.path.isfile(index_path):
        print(f"错误: 在 {directory} 中未找到 index.html")
        print("请先运行打包: cd frontend && npx next build --webpack")
        sys.exit(1)

    # 绑定处理器
    handler = functools.partial(SPARequestHandler, directory=directory)

    # 启动服务器
    with socketserver.TCPServer(("0.0.0.0", port), handler) as httpd:
        print(f"╔══════════════════════════════════════════╗")
        print(f"║  WorldviewAssistance 静态服务器           ║")
        print(f"╠══════════════════════════════════════════╣")
        print(f"║  目录: {directory:<34s}║")
        print(f"║  端口: {port:<34d}║")
        print(f"╠══════════════════════════════════════════╣")
        print(f"║  本地: http://localhost:{port:<22d}║")
        print(f"║  局域: http://{get_local_ip()}:{port}{' ' * max(0, 22 - len(get_local_ip()) - len(str(port)))}║")
        print(f"╚══════════════════════════════════════════╝")
        print(f"\n按 Ctrl+C 停止服务器\n")

        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n服务器已停止")
            sys.exit(0)


def get_local_ip():
    """获取本机局域网 IP"""
    import socket
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"


if __name__ == "__main__":
    main()
