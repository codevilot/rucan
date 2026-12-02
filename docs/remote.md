# Remote workspaces

To create a managed OpenSSH tab from the CLI, run `rucan new ssh -o StrictHostKeyChecking=ask -- user@host` and select the new session in Rucan. You can use an IP address or an SSH alias as the destination. The agent that owns the session runs OpenSSH with its host’s SSH configuration and credentials. The tab supports OpenSSH's host-key confirmation and authentication prompts. Click **+** on the SSH tab's row to open another connection to the same destination. If the tab has reported a working directory through OSC 7, the new shell starts there.

## Reconnect an interactive SSH tab

Open a tab from an SSH alias in **New workspace** or a local `rucan new ssh` invocation with just a destination and optional host verification as shown above. If OpenSSH reports a connection failure, Rucan keeps the workspace and retries in the same PTY. Press **Enter** to retry immediately or **Ctrl+C** to stop during the wait. The tab clears its visible screen between attempts so OpenSSH can show the current authentication prompt. Reconnecting opens a fresh remote shell and can reuse the tab's starting directory. For running remote commands and shell state, use a remote tmux session or an agent-backed workspace.

## Agent-backed remote workspaces

Use a host alias from your OpenSSH configuration. Establish trust with OpenSSH before opening the workspace. Rucan uses the configured alias, keys, ProxyJump, SSH agent, and host verification. In a local terminal, `remote inspect`, `remote install`, and `remote open` can also use OpenSSH password prompts. Run `ssh <alias>` once and verify the host key if the host is new. After installation, select **Persistent SSH** for the alias in **New workspace**, or run `rucan remote open <alias>`. Start applications you want to keep running inside that workspace.

```sh
rucan remote inspect gpu-server
rucan remote install gpu-server
rucan remote open gpu-server
rucan ls --host gpu-server
rucan attach gpu-server:<session-id>
```

The install command selects a matching packaged artifact. In a development checkout, supply the binary and a SHA-256 obtained independently from the artifact:

```sh
rucan remote install gpu-server ./rucan-agent-linux-arm64 <trusted-sha256>
```

The remote daemon is detached with `setsid`, with standard streams redirected. A separate OpenSSH stdio bridge connects to its private Unix socket. The target needs a Unix shell and common command-line utilities. It can receive the binary without a remote internet connection and runs without Node.js, npm, Rust or tmux.

Remote platform checks report OS, architecture and libc or macOS version. On a systemd host, the reported linger field is a clue about logout policy. Some installations terminate all processes in an SSH user scope even after the child detaches. Test this with a disposable session on the intended host. RUCAN does not enable lingering or change machine policy.

If the SSH transport drops while the workspace UI is open, the UI reconnects and attaches to the existing session. When SSH requires a password again, OpenSSH prompts in the local terminal before Rucan restores the workspace view. Agents preserve temporary and pinned native sessions when SSH drops. Pinning controls the explicit exit policy in the workspace. Host reboot or agent shutdown ends the ownership of native PTYs. tmux sessions are owned by the tmux server and are kept separate from RUCAN's lifecycle.

The isolated SSH test uses a networkless Linux container and connects through OpenSSH ProxyCommand to its loopback listener. Separate SSH identities exercise reconnect after the first client process group is killed.

## File browsing

The command palette starts browsing in the selected workspace's current directory on the workspace agent. Older agents fall back to the workspace's starting directory. For a managed tab opened through an SSH alias in **New workspace**, Rucan initializes working-directory reporting. Bash reports the directory after each change when the next prompt appears. Other shells report the starting directory and can provide live updates through their own OSC 7 prompt integration. Reopen an already running tab to load the new setup. Manually launched and resumable SSH sessions rely on the remote shell or tmux to forward OSC 7. File browsing also requires a reachable Rucan agent with non-interactive OpenSSH authentication. Browse and preview requests go to that destination. Direct SSH tabs opened from a remote agent can use an agent-backed workspace on the final destination for file access.

A local shell running foreground OpenSSH can display its SSH destination in the sidebar until the SSH process exits. The label includes an explicitly supplied account, such as `ops@host` or `ssh -l ops host`. Managed tabs keep the explicit account when a directory report supplies the server address. A detected destination used only for display does not make an SSH command with custom options safe to clone. Use a saved alias to preserve connection options.
