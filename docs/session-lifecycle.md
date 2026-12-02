# Session lifecycle

```mermaid
stateDiagram-v2
  [*] --> Running
  Running --> Running: attach, detach, switch or change pin
  Running --> Exited: child exits or explicit termination
  Running --> Exited: configured temporary orphan cleanup
  Exited --> [*]: bounded metadata cleanup
```

The agent creates the PTY and retains ownership across client detach, crash or SSH loss while the host leaves the daemon running. Pinning changes metadata on the same live session. A session can have multiple observers, with one explicitly granted input and resize lease.

When the selected session ends, the UI switches to the next running session. When the last running session ends, the UI exits and restores the terminal's original screen.

A session can occupy a pane in the split work area or run in the background. The **×** in a pane header hides the pane, leaving the session and its running child in the sidebar. The **×** on a managed session's sidebar row opens the confirmation to terminate that session.

Quit Rucan closes the UI immediately and applies `defaults.on_exit`. The default and legacy `ask` setting keep all sessions. Explicit `keep-pinned` and `terminate` settings still apply to managed sessions. External tmux sessions require independent ownership handling. Temporary orphan retention is opt-in and should only run when the session is unpinned and has no clients. Persisted metadata cannot resurrect a process after the agent or host stops.

In an agent-backed workspace, the UI replaces disconnected SSH bridge channels and attaches to the same session ID. The remote agent continues to own the shell and PTY during local SSH reauthentication.

Remote process survival depends on SSH detach and the host's user process cleanup policy. Detect unsupported environments and report them to the user. System policies require administrator control.

After an agent request times out, the UI keeps the last screen visible and retries the connection with a capped delay. When the agent responds, the UI reacquires the input lease and refreshes the terminal. Input entered while disconnected is discarded. A workspace selected from the sidebar or palette while disconnected opens when the agent returns. A read-only view checks for the lease periodically and takes it once the current controller releases it. An interrupted output watch also retries and requests a new full snapshot when it reconnects.

## Local native agent

The local agent now owns native PTYs across Unix socket connections. The first controller owns the input and resize lease, and later connections can observe. Closing the controlling connection releases its lease while preserving the running child. Temporary and persistent sessions both survive disconnect. Startup lock ownership prevents competing agents from claiming the same private socket.

A Tokio task exclusively owns each child handle and uses SIGCHLD notifications to reap it. This avoids races between a reaper and a termination request using a recycled PID. A dedicated writer thread drains each PTY's bounded input queue. An input request can wait for queue space on its own connection while other connections remain responsive. The terminal parser processes output with a bounded scrollback even when watchers are absent.

An explicit workspace rename lives in the agent session metadata. It remains after reattaching to the same live session and takes precedence over the automatic host and folder label.

The sidebar BG control changes the pin on the selected managed session. The pin is used by the keep-pinned exit policy. Choosing to close the UI and keep all sessions retains both pinned and unpinned sessions.

Locally opened SSH tabs can share an authenticated OpenSSH connection. Each tab has its own remote shell and PTY. OpenSSH keeps the shared connection alive while channels are active and expires the master after 60 idle seconds. A disconnected SSH transport ends ordinary SSH channels. Remote agent and tmux sessions have their own lifecycle.

Existing resumable SSH tabs run a local reconnect worker in the managed PTY. Each workspace has its own remote tmux session, which owns the interactive shell. The worker retries OpenSSH transport failures with a capped delay and offers Enter to retry sooner or Ctrl+C to stop. It inherits the local PTY for password prompts. Ending the local tab stops its reconnect worker. The remote tmux session can continue until its shell exits or the tmux server stops.

A local retry worker owns each OpenSSH child for a managed interactive SSH tab opened through the UI or a destination-only local CLI invocation. The agent owns the worker and its PTY for the lifetime of that workspace. On an OpenSSH connection failure, the worker waits with capped backoff and starts another OpenSSH child on the same PTY. Exiting the remote shell normally ends the workspace. A plain SSH reconnect opens a new remote shell. A resumable tab leaves the remote shell under tmux ownership.
