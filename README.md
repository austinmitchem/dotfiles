# dotfiles

Shell, Git and prompt configuration for macOS, Linux, WSL and Windows, managed with [chezmoi](https://www.chezmoi.io/).

## Set up a new machine

For Windows itself (not WSL), skip to [Set up a Windows machine](#set-up-a-windows-machine).

Run this in a terminal:

```sh
sh -c "$(curl -fsLS get.chezmoi.io/lb)" -- init --apply austinmitchem
```

If `curl` is not installed, use `wget` instead:

```sh
sh -c "$(wget -qO- get.chezmoi.io/lb)" -- init --apply austinmitchem
```

The command downloads chezmoi to `~/.local/bin`, clones this repo and applies it. In order, it:

1. Installs zsh if it is missing and makes it the login shell.
2. Installs [Homebrew](https://brew.sh/) if it is missing, then everything in the [Brewfile](Brewfile). Apps and fonts are installed on macOS only.
3. Writes the dotfiles.
4. Applies macOS system defaults (macOS only).

When it finishes, open a new terminal to start zsh. On WSL, close the terminal or run `wsl --shutdown` from Windows first. The first launch takes a few seconds while the zsh plugins download.

Homebrew also installs chezmoi, so the copy in `~/.local/bin` can be deleted afterwards.

## Set up a Windows machine

Windows gets its own clone of this repo, separate from the one in WSL. The two stay in step through GitHub.

Open "Windows PowerShell" from the Start menu and run these one at a time. The first allows local scripts to run, the second installs [Scoop](https://scoop.sh/), the Windows counterpart of Homebrew.

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

```powershell
Invoke-RestMethod -Uri https://get.scoop.sh | Invoke-Expression
```

```powershell
scoop install git chezmoi
```

```powershell
chezmoi init --apply austinmitchem
```

On a machine that already has a `.gitconfig` or other dotfiles, run `chezmoi init austinmitchem` and `chezmoi diff` first to see what `chezmoi apply` would replace.

In order, the last command:

1. Installs everything in the [scoopfile](scoopfile.json), including PowerShell 7 and the Meslo Nerd Font.
2. Writes the dotfiles: the PowerShell 7 profile, the Git Bash config, the Git config and the Starship prompt.

### Finish in Windows Terminal

Windows Terminal settings are not managed here. Open its settings (`Ctrl+,`) and:

1. Under Startup, set the default profile to "PowerShell". That is PowerShell 7; "Windows PowerShell" is the old one that ships with Windows. If it is not listed, restart Windows Terminal, or add a profile with the command line `pwsh.exe`.
2. Under Profiles, Defaults, Appearance, set the font face to one of the "MesloLG Nerd Font" faces.
3. Add a profile named "Git Bash" with the command line `%USERPROFILE%\scoop\apps\git\current\bin\bash.exe --login -i` and the starting directory `%USERPROFILE%`.

### Which shell to use

| Shell | Use it for |
|---|---|
| PowerShell 7 | Day-to-day work. It has the same prompt, the same aliases as `~/.aliases`, and suggestions from history as you type (right arrow accepts). |
| Git Bash | Running bash scripts against Windows files and programs. It reads `~/.aliases` directly. |
| WSL | Linux work. It has its own home folder and its own clone of this repo. |

Things that differ from macOS and Linux:

- Typing `bash` in PowerShell opens WSL, not Git Bash. Use the Git Bash profile, or run `git-bash`.
- The same folder is `C:\Users\you` in PowerShell, `/c/Users/you` in Git Bash and `/mnt/c/Users/you` in WSL.
- For a repo on the `C:` drive, use Git from PowerShell or Git Bash. Git inside WSL is slow there and reads the WSL config.
- Machine-specific PowerShell settings go in `~/.profile.local.ps1`, the counterpart of `~/.zshrc.local`.

## Set up Git

The shared `.gitconfig` holds no identity or credentials. Those live in `~/.gitconfig.local`, which chezmoi creates once.

### 1. Set your identity

Edit `~/.gitconfig.local`, uncomment the `[user]` section and fill in your details:

```ini
[user]
	name = Austin Mitchem
	email = me@example.com
```

Check it with:

```sh
git whoami
```

### 2. Create an SSH key

Each machine gets its own key.

```sh
ssh-keygen -t ed25519 -C "$(git config user.email)"
```

This writes the private key to `~/.ssh/id_ed25519` and the public key to `~/.ssh/id_ed25519.pub`.

### 3. Add the key to GitHub

Copy the public key:

```sh
cat ~/.ssh/id_ed25519.pub
```

On macOS, `pbcopy < ~/.ssh/id_ed25519.pub` copies it to the clipboard instead.

Paste it into [GitHub → Settings → SSH keys → New SSH key](https://github.com/settings/ssh/new). Give it a title that names the machine.

### 4. Test it

```sh
ssh -T git@github.com
```

The first connection asks you to confirm GitHub's host fingerprint; type `yes`. A working setup replies with `Hi <username>! You've successfully authenticated`.

### 5. Use SSH remotes

The bootstrap command cloned this repo over HTTPS, which is fine for pulling but cannot push. Switch it to SSH:

```sh
chezmoi git -- remote set-url origin git@github.com:austinmitchem/dotfiles.git
```

## Day-to-day

| Task | Command |
|---|---|
| Pull and apply the latest changes | `chezmoi update` |
| Preview what apply would change | `chezmoi diff` |
| Edit a dotfile in the source repo | `chezmoi edit ~/.zshrc` |
| Go to the source repo | `chezmoi cd` |
