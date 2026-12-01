# Rucan workspace guide

Keep a project shell, a test runner, and a dev server visible in one terminal. Add an SSH workspace from the same sidebar and return to running sessions after closing the interface.

![Rucan showing three terminal sessions in a split work area](images/split-workspace.png)

_Captured from Rucan 0.1.25 on macOS with demo shell output and example SSH hosts._

## Start a workspace

```sh
npx --prefer-online rucan@latest
```

Click **+ New workspace** at the bottom of the sidebar. Select **localhost** to open a local shell, or type to filter the SSH aliases from your local OpenSSH config.

![New workspace chooser listing localhost, Edit SSH config, and two example SSH aliases](images/workspace-chooser.png)

The **+** beside a workspace opens another shell on the same connection. Its sidebar label starts as an address and folder, such as `localhost / project`. Rucan uses the current directory when it can determine it. For a local Rucan-managed SSH tab, the new shell can share the authenticated OpenSSH connection for that destination.

Press **Option+↑/↓** on macOS or **Alt+↑/↓** on Linux and Windows via WSL to switch to the previous or next workspace in sidebar order. The selection stops at the ends of the list. Sidebar order for running sessions is saved separately for each agent connection and restored after reopening the UI or updating Rucan.

## Arrange terminals side by side

1. Move the pointer over a workspace row in the sidebar and drag from its name, number, or empty space. The row highlights and compatible terminals show a grab pointer.
2. Hover near the left, right, top, or bottom edge of a terminal pane. The **Drop here** highlight shows where it will appear.
3. Release over the preview to place the pane. The row stays grabbed as you cross the center. Release outside a drop zone or press **Esc** to cancel.

![A shaded Drop here region previewing a split on the right edge of the focused terminal](images/split-preview.png)

You can display up to four terminals. Click a pane to focus it, drag the divider to resize it, or drag its workspace row again to move it. Clicking **×** in a pane header hides the pane and keeps the session running in the sidebar. The sidebar **×** opens a confirmation to end the session.

## Edit SSH aliases in the work area

From **+ New workspace**, choose **Edit SSH config**. The editor opens on the right. Save your changes, close the editor, and reopen the chooser to see the updated aliases. The local command palette also offers **Edit SSH config**.

![The SSH config open in a terminal editor in Rucan's right-hand work area](images/ssh-config-editor.png)

SSH tabs opened from the local palette or workspace chooser stay visible and retry after connection failures. **SSH connect** reopens a fresh shell. **SSH connect and resume** reattaches to the existing tmux session when the server has tmux. Press **Enter** to retry immediately during a wait, or **Ctrl+C** to stop. If OpenSSH prompts for your password again, complete the prompt in the terminal. See [remote setup](remote.md) for the agent-backed workflow.

## Keep working across sessions

| Action                                | Where to find it                                                                                                                        |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Rename a workspace                    | Click the pencil beside its name, then press **Enter** to save.                                                                         |
| Browse files                          | Open **Browse files** in the palette. Press **V** on a supported local video, audio file, image, or PDF to open it in your default app. |
| Close the interface and keep sessions | Choose **Close UI and keep sessions** in the palette. Reopen Rucan to find the running sessions.                                        |
| End the focused shell                 | Run `exit` in the shell. Closing the last session restores the original terminal screen.                                                |

Open the palette with **Option+Space** on macOS or **Alt+Space** on Linux and Windows via WSL. You can also click its shortcut in the footer. Drag across a terminal pane to copy text. The selection stays highlighted after release until you interact again or the selected text changes. Choose **Select terminal text** for your terminal's native selection. Rucan hides the sidebar for that mode. Choose **Resume mouse controls** from the keyboard palette to restore the sidebar and its drag controls. Native sessions depend on their agent and host staying up. Split placement belongs to the current UI run.
