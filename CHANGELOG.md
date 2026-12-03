# Changelog

## 0.1.36

- Keep scroll-wheel reports out of ordinary managed SSH shells and bracketed paste input.

## 0.1.35

- Keep terminal text selection active through mouse tracking changes and delayed mouse reports.
- Prevent partial mouse reports from appearing as typed text in the shell.

## 0.1.34

- Let OpenSSH prompt for a password when opening, installing, or reconnecting an agent-backed remote workspace. The remote agent keeps the existing terminal session alive during transport loss.

## 0.1.33

- Request button-drag reporting before all-motion tracking for sidebar compatibility.
- Clear the visible SSH screen between retries so the current authentication prompt is easy to find.
- Remove the two SSH commands from the palette. SSH aliases remain available in New workspace.

## 0.1.32

- Restore sidebar workspace order after restarting or updating Rucan.
- Keep sidebar drags for pane placement and hide the sidebar during terminal-native text selection.

## 0.1.31

- Keep local interactive SSH tabs open and retry after connection failures, including on servers without tmux.
- Keep terminal text highlighted after copying until the next interaction or a change to the selected text.
- Stop clicked URLs at an unmatched closing parenthesis or bracket, even when prose follows without a space.

## 0.1.30

- Drag workspace rows into split panes from their labels, numbers, or empty space. Hovering highlights the row, and dragging stays active through layout changes.
- Recognize Escape-prefixed Option arrows in normal and application cursor modes.

## 0.1.29

- Switch to the previous or next workspace using the command palette modifier and the arrow keys.
- Show explicitly supplied SSH accounts in sidebar labels.

## 0.1.28

- Update default sidebar labels for foreground SSH sessions, including common connection flags.
- Open visible terminal web addresses in the default browser on click.

## 0.1.27

- Dismiss workspace dialogs with an outside click without activating controls underneath.

## 0.1.26

- Batch large pastes and wait for space in the PTY input queue.
- Copy text by dragging in terminal panes, including mouse-enabled applications.
- Remove brackets from automatic workspace names and restore them by saving a blank custom name.

## 0.1.25

- Label unnamed sidebar sessions with the address and current folder, including shells opened with the row's plus button.
- Toggle terminal-native drag selection from the command palette.
- Add an illustrated workspace guide.

## 0.1.24

- Keep retrying agent connections after a timeout and open the last workspace selected while offline.
- Restore terminal output and reclaim input when the other client releases the lease.

## 0.1.23

- Open the same workspace chooser from the sidebar and command palette, with localhost as the first option.
- Keep the workspace row's plus button as a shortcut for another shell on the same connection.

## 0.1.22

- Show the host and current folder in default sidebar names and retain explicit names when reattaching.
- Report working-directory changes from Bash in newly opened managed SSH tabs.
- Restore Option+Space as the primary macOS palette shortcut.

## 0.1.21

- Open the command palette with Command+Space on macOS and Alt+Space on Linux and WSL when the terminal forwards the shortcut. See the README for terminal mappings.

## 0.1.20

- Open the SSH configuration editor from the new workspace chooser in the terminal work area.

## 0.1.19

- Open the workspace chooser below the sidebar list to reuse the current connection or choose a saved SSH alias.
- Edit the user OpenSSH configuration from the command palette.

## 0.1.18

- Resume remote tmux shells after SSH transport interruptions, including password reauthentication.
- Retry with a capped delay. Press Enter to retry sooner or Ctrl+C to stop.

## 0.1.17

- Share an authenticated OpenSSH connection across locally opened SSH tabs.
- Open the first shared SSH tab from the command palette.

## 0.1.16

- Open another SSH session to the same host when an older local agent still owns the original terminal.

## 0.1.15

- Show up to four terminal panes with a drop preview, click-to-focus, and draggable dividers.
- Hide panes without closing their running sessions.
- Open another session to the same foreground SSH destination and brighten default ANSI blue.
- Open supported local media and PDFs from the file explorer in the default application.

## 0.1.14

- Open the workspace rename dialog with the current name filled in.
- Open another SSH session to the same destination from the sidebar, even when the reported remote directory is unavailable.

## 0.1.13

- Restore the original terminal screen when the last session exits.
- Rename sessions from the sidebar using the pencil icon.
- Quit immediately from the command palette using the configured exit policy.

## 0.1.12

- Highlight the sidebar divider and show a horizontal resize pointer in compatible terminals while dragging.

## 0.1.11

- Added palette actions to move the sidebar between the left and right edges.
- Widened the clickable new-session and close buttons.
- Removed SSH connect, host switching, tmux management, and terminal history from the command palette.

## 0.1.10

- Added a close button to managed workspace rows with a confirmation dialog before stopping the session.

## 0.1.9

- Added a plus button to each workspace row that opens a new session from that row's current directory.
- Preserved the destination and reported working directory when opening another session from an SSH tab.

## 0.1.8

- Added sidebar controls to open a session in the selected context and toggle background pinning.
- Reused the SSH destination when opening a session from an interactive SSH tab.
- Started file browsing in the selected terminal's working directory on its host.

## 0.1.7

- Kept the command palette in a fixed position while filtering results.
- Made the footer and visible palette results clickable and guarded against stale clicks.
- Passed F12 through to the terminal application.

## 0.1.6

- Combined workspace actions and session switching in one command palette.
- Removed the Ctrl menu shortcut so control keys are delivered to the shell.

## 0.1.5

- Showed Option+Space on macOS and Alt+Space on Linux in the command palette shortcut hint.
- Made the sidebar resizable by dragging its divider and collapsible from the workspace menu.

## 0.1.4

- Offered to update, continue, or skip a release at startup.
- Kept the update in the menu when the user had already started interacting with the terminal.

## 0.1.3

- Added colored workspace tabs, sidebar actions, navigation hints, and a footer version badge.
- Added a searchable command palette accessible with Alt+Space or Space in the workspace menu.
- Added sidebar buttons for new workspaces and interactive OpenSSH tabs.
- Added an on-demand update check in the workspace menu and reopened the active session after updating.

## 0.1.2

- Removed exited sessions from the numbered workspace list and switched to the next running workspace.
- Added F12 as an alternative menu shortcut and clarified how to quit the shell or the UI.
- Showed session commands when invoking Rucan from a managed shell without arguments.

## 0.1.1

- Made workspace navigation and exit actions easier to find.
- Displayed the running CLI version in the workspace header.
- Repainted the workspace when the terminal size changes.
- Checked that the npm archive includes all four native agents and starts the matching bundled agent.

## 0.1.0

- Renamed the project, npm package, and CLI to Rucan. The native agent is `rucan-agent`.

- Added a strict YAML config loader and a labeled workspace fixture.
- Added a native PTY probe and a reference terminal parser experiment.
- Documented proposed protocol, session lifecycle and rendering boundaries.
- Added local native PTY sessions with same-user socket discovery, input leases, persistence metadata and bounded snapshot watching.
- Added the interactive local workspace with a single terminal compositor, row patches, focus routing and exit policies.
- Added OpenSSH deployment and reconnect, with verified offline transfer.
- Added lazy filesystem browsing, safe previews and separate editor sessions.
- Added optional tmux discovery and attachment with external session protection.
- Added multi-platform release candidate packaging and user-approved update flows.
