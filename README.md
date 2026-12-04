# dotfiles

Shell, Git and prompt configuration for macOS, Linux and WSL, managed with [chezmoi](https://www.chezmoi.io/).

## Set up a new machine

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
