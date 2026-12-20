# PowerShell 7 profile (Windows only, see .chezmoiignore).
# The Windows counterpart of .zshrc. The aliases mirror ~/.aliases.

# Add ~/.local/bin to the PATH for user-installed binaries
$localBinPath = Join-Path $HOME '.local\bin'
if (($env:PATH -split ';') -notcontains $localBinPath) {
    $env:PATH = "$localBinPath;$env:PATH"
}

# Prompt: Starship (shares ~/.config/starship.toml with zsh)
if (Get-Command starship -ErrorAction SilentlyContinue) {
    $env:STARSHIP_LOG = 'error'
    Invoke-Expression (& starship init powershell)
}

# fnm (Node version manager)
if (Get-Command fnm -ErrorAction SilentlyContinue) {
    fnm env --use-on-cd --version-file-strategy=recursive --shell powershell | Out-String | Invoke-Expression
}

# Default editor
if (Get-Command code -ErrorAction SilentlyContinue) {
    $env:EDITOR = 'code --wait'
}

# Line editing. Skipped when output is redirected, where predictions are not supported.
if (-not [Console]::IsOutputRedirected) {
    # Suggest the rest of the line from history as you type, like zsh-autosuggestions.
    # Right arrow accepts the suggestion.
    Set-PSReadLineOption -PredictionSource HistoryAndPlugin
    Set-PSReadLineOption -PredictionViewStyle InlineView

    # History
    Set-PSReadLineOption -MaximumHistoryCount 50000
    Set-PSReadLineOption -HistoryNoDuplicates
    Set-PSReadLineOption -HistorySearchCursorMovesToEnd

    # Tab opens a menu of completions. Up and down search history for what is already typed.
    Set-PSReadLineKeyHandler -Key Tab -Function MenuComplete
    Set-PSReadLineKeyHandler -Key UpArrow -Function HistorySearchBackward
    Set-PSReadLineKeyHandler -Key DownArrow -Function HistorySearchForward
}

# Aliases. PowerShell aliases cannot carry arguments, so most of these are functions.

# Start a fresh shell in this window. PowerShell has no `exec`, so the old shell exits when the new one does.
function reload { pwsh -NoLogo; exit }
Set-Alias -Name rl -Value reload

function dc { docker compose @args }
function ll { Get-ChildItem -Force @args }
Set-Alias -Name cl -Value Clear-Host
function ppath { $env:PATH -split ';' }
Set-Alias -Name kl -Value kubectl
function rm-containers { docker container rm (docker ps -aq) }
function stop-containers { docker container stop (docker ps -q) }
function cdr { Set-Location (git rev-parse --show-toplevel) }
Set-Alias -Name git-root -Value cdr
function pip-clean { pip freeze | ForEach-Object { pip uninstall -y $_ } }
Set-Alias -Name oc -Value opencode

function cz {
    if ($args.Count -gt 0 -and $args[0] -eq 'code') {
        $remainingArguments = @($args | Select-Object -Skip 1)
        code (chezmoi source-path) @remainingArguments
    } else {
        chezmoi @args
    }
}

# Local configurations
$localProfilePath = Join-Path $HOME '.profile.local.ps1'
if (Test-Path $localProfilePath) {
    . $localProfilePath
}
