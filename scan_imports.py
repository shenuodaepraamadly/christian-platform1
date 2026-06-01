import os
import re
from pathlib import Path

def get_all_files(root_dir):
    files = []
    for root, dirs, filenames in os.walk(root_dir):
        # Skip hidden directories and node_modules
        dirs[:] = [d for d in dirs if not d.startswith('.') and d != 'node_modules']
        for filename in filenames:
            if filename.endswith(('.ts', '.tsx', '.js', '.jsx')):
                files.append(os.path.join(root, filename))
    return files

node_builtins = {'fs', 'path', 'http', 'https', 'url', 'querystring', 'util', 'events', 'stream', 'buffer', 'crypto', 'os', 'cluster', 'child_process', 'net', 'tls', 'dgram', 'dns', 'readline', 'repl', 'vm', 'zlib', 'assert', 'module'}

package_imports = set()

files = get_all_files('src')
for file_path in files:
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()
            # Match import statements - capture full package name
            import_matches = re.findall(r'import\s+.*\s+from\s+[\"\']([^\"\']*)[\"\']', content)
            for match in import_matches:
                if match.startswith('@/') or match.startswith('./') or match.startswith('../'):
                    continue
                # Extract the package name (up to first slash for non-scoped, or second slash for scoped)
                if match.startswith('@'):
                    # Scoped package like @radix-ui/react-dialog -> @radix-ui/react-dialog
                    # or @radix-ui/react-dialog/components -> @radix-ui/react-dialog
                    parts = match.split('/')
                    if len(parts) >= 2:
                        pkg = parts[0] + '/' + parts[1]
                    else:
                        pkg = match
                else:
                    # Non-scoped package like lucide-react/icons -> lucide-react
                    pkg = match.split('/')[0]
                if pkg and pkg not in node_builtins:
                    package_imports.add(pkg)
            # Match require statements
            require_matches = re.findall(r'require\([\"\']([^\"\']*)[\"\']\)', content)
            for match in require_matches:
                if match.startswith('@/') or match.startswith('./') or match.startswith('../'):
                    continue
                if match.startswith('@'):
                    parts = match.split('/')
                    if len(parts) >= 2:
                        pkg = parts[0] + '/' + parts[1]
                    else:
                        pkg = match
                else:
                    pkg = match.split('/')[0]
                if pkg and pkg not in node_builtins:
                    package_imports.add(pkg)
    except Exception as e:
        print(f'Error reading {file_path}: {e}')

print('Packages found in imports:')
for pkg in sorted(package_imports):
    print(pkg)
