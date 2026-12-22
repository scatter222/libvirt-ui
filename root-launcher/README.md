# Run as root from the application list

`install.sh` makes the LibVirt UI menu entry start the app as root
on Linux, with a password prompt (`pkexec`) at each launch. Install the app
first, then run this as your normal user:

```bash
./root-launcher/install.sh                      # finds libvirt-ui in PATH
./root-launcher/install.sh /opt/app/libvirt-ui  # or pass its path
./root-launcher/install.sh --uninstall          # undo
```

It writes `/usr/local/bin/libvirt-ui-root` and a menu entry override in
`~/.local/share/applications`. It only affects the user who runs it.

What changes when the app runs as root:

- **VirtualBox VMs are per user.** The app lists root's VMs, not yours, and new
  ones go in the `root` subfolder of the machine and shared folder directories.
- **Kerberos sign-in** may fail, because your user's tickets aren't passed on.
- **Web links** open a browser as root, which may fail or lack your logins.
- **The Chromium sandbox is off**, so a flaw in displayed content exposes root.
