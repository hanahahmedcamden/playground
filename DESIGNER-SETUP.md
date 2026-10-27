# Designer setup

This guide is for Camden designers using a Mac. You do not need to be a developer to run the prototype kit locally.

## What to install

Install these apps first:

- [GitHub Desktop](https://desktop.github.com/download/), to clone and update the repository.
- [Codex](https://openai.com/codex/), to ask for changes to journeys and pages.
- The [Node.js 22.23.4 macOS installer](https://nodejs.org/dist/v22.23.4/node-v22.23.4.pkg), to run the prototype on your Mac.
- (optional) [Visual Studio Code](https://code.visualstudio.com/), to open and read the code when you want to inspect what Codex changed.


The normal Node.js desktop installer includes `node` and `npm`. It does not include `nvm`, and designers do not need `nvm`.

If you already use `nvm`, the project includes `.nvmrc` so `start.command` and `update.command` can select Node 22.23.4 for you. From the project folder, run `nvm install` followed by `nvm use`.

If you use the normal macOS installer, install version 22.23.4 using the link above, then reopen Terminal and check that `node --version` prints `v22.23.4`. Run `npm run build` from the project folder to check the build.

## Clone with GitHub Desktop

1. Open GitHub Desktop.
2. Choose **File > Clone repository**.
3. Select this repository from GitHub.
4. Choose where to save it on your Mac.
5. Click **Clone**.

In the **Clone a Repository** window, search for `Camden` or `garethfoote/Camden-Prototyping-Kit`, then select **Camden-Prototyping-Kit** under **Your Repositories**. The account name may be different if the repository belongs to a Camden organisation.

![GitHub Desktop Clone a Repository window showing Camden-Prototyping-Kit](docs/images/github-desktop-clone-repository.png)

## Open the repo in Codex

1. Open Codex.
2. Choose **File > Open folder**.
3. Select the folder you cloned with GitHub Desktop.
4. This will create a project with the name of the cloned repo.
5. From here you can start prompting.

You should now see the cloned repository listed under **Projects** in Codex and selected in the left-hand panel. The project name will usually match the folder or repository name.

![Codex with the cloned repository open as a project](docs/images/codex-opened-repository.png)

Useful copy-paste prompts are in [PROMPTS.md](PROMPTS.md).

## What is a skill?

A Codex skill is a set of instructions for a repeatable type of work. This repository includes a Camden prototyping skill so you do not need to remember all the technical patterns or find the perfect prompt before you begin. You can read [OpenAI's guide to Codex skills](https://learn.chatgpt.com/docs/build-skills) for a general explanation.

The skill helps Codex to:

- understand that this is a Camden transactional prototype
- inspect the existing example journeys before making changes
- propose a page flow and point out assumptions
- use the existing Camden frontend and GOV.UK patterns
- add routes, Nunjucks pages, validation and session-backed answers consistently
- check the result and tell you which pages to review

It does not replace your design judgement. You still describe the service, users, questions and content. It also does not publish anything automatically.

## Use the Camden prototyping skill

With the repository open in Codex, start with a plain-language request. You can mention the skill explicitly with `$camden-prototyping`:

```text
$camden-prototyping Create a new Camden prototype journey for a service to Borrow the mayor’s umbrella.
```
It will then prompt you to provide the details of that journey. You can provide a list of pages with questions and possible answers; a sketch of an interface; some screenshots or wireframes. If there are ambiguities about the answers it should prompt you to clarify.

Here is an example of a journey in text:
```text
- Start page
- Is it raining today? [Yes or No]
    - [No branch] Early termination page that states, "We're sorry you can’t borrow the mayor’s umbrella today as it is not raining."
    - [Yes branch]
        - What date do you need the umbrella? [Date input with hint "For example, 16 4 2026”]
        - Where do you want the umbrella delivered to? [Address input fieldset]
        - What date will you return the umbrella? [Date input with hint "For example, 16 4 2026”]
        - Check your answers page
    - Confirmation page with a random reference number
```


You can also ask for a specific kind of change:
```text
$camden-prototyping Add a conditional branch to this journey. If the users selects that they live in the UK take them to a UK specific address entry.  
```

Codex should explain the proposed journey before making a substantial change. Review that explanation and correct the service details or wording before asking it to continue if needed.

If the skill does not appear after you update the repository, restart Codex. You can use the examples in [PROMPTS.md](PROMPTS.md) as a fallback or when you want to give Codex a particularly detailed brief.

## Open the code in VS Code

1. Open Visual Studio Code.
2. Choose **File > Open Folder**.
3. Select the folder you cloned with GitHub Desktop.

You can use VS Code to review pages, routes and copy changes. The most common files are in `app/routes.js` and `app/views`.

## Start the prototype

1. In Finder, open the cloned repository folder.
2. Double-click `start.command`.
3. Leave the Terminal window open while you use the prototype.

The first run may take a few minutes because it installs the project dependencies.

If macOS says it cannot run `start.command`, open Terminal in the repository folder and run:

```sh
chmod +x start.command update.command
```

Then double-click `start.command` again.

## View it in the browser

Open:

```text
http://localhost:3000
```

If port `3000` is busy, `start.command` will try:

```text
http://localhost:3010
```

The Terminal window will show the exact address to open.

## Stop the prototype

Click the Terminal window that is running the prototype, then press:

```text
Control+C
```

You can close the Terminal window after it stops.

## If the port is busy

If the Terminal says the port is busy:

1. Stop any other prototype Terminal windows with `Control+C`.
2. Double-click `start.command` again.
3. If it is still busy, ask Codex: `The Camden prototype port is busy. Help me find and stop the local process safely.`

## Update the kit

To get the latest repository changes:

1. Make sure the prototype is stopped.
2. Double-click `update.command`.
3. When it finishes, double-click `start.command`.

`update.command` gets the latest committed changes from GitHub, reinstalls the exact project dependencies, and runs a build check. It does not publish your work or make a commit.

If GitHub Desktop says you have local changes, ask Codex to review them before updating.

## Password protect a deployed prototype

See [PUBLISHING.md](PUBLISHING.md) for how to publish a prototype to GitHub, deploy it on Render and set a password for deployed access.
