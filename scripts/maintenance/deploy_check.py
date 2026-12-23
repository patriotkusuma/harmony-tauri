import os
import paramiko

host = os.environ.get('SSH_HOST', 'harmonylaundry.my.id')
port = int(os.environ.get('SSH_PORT', '36786'))
username = os.environ.get('SSH_USER', 'patriot')
password = os.environ.get('SSH_PASS') or None
remote_dir = os.environ.get('REMOTE_DIR', '/home/patriot/kasir/kasir.harmonylaundry.my.id')

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect(host, port, username, password)

commands = [
    f'cat {remote_dir}/docker-compose.yml',
    f'ls -la {remote_dir}'
]

for cmd in commands:
    print(f"=== {cmd} ===")
    stdin, stdout, stderr = ssh.exec_command(cmd)
    print(stdout.read().decode())
    print(stderr.read().decode())

ssh.close()
