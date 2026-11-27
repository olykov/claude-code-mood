# mood

A seasonal backdrop mod for the Claude desktop app. The scene changes with the season.

![Winter scene](docs/screenshot.png)

Now: winter.

- The tree lights dim as the five-hour limit is used up.
- The snow on the ground gets deeper as the weekly limit is used up.
- A robin holds a sign with both numbers.

## Install

Paste this into Claude Code:

```text
Install the mood mod: run `claude plugin marketplace add olykov/claude-code-mood`, then `claude plugin install mood@mood --scope user`, then turn on auto-update for the mood marketplace. Tell me when it is done.
```

Or run it yourself:

```bash
claude plugin marketplace add olykov/claude-code-mood
claude plugin install mood@mood --scope user
```

The backdrop shows in new sessions of the desktop app.

## Updates

New seasons arrive as updates. Turn on auto-update in `/plugin` → Marketplaces → mood, or update by hand:

```bash
claude plugin update mood@mood
```
