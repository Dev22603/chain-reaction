# Deploying Chain Reaction on AWS

A step by step guide written for someone who has never used AWS before. Every
screen, every button, every URL. Follow it top to bottom and do not skip ahead.

Expect it to take about 90 minutes the first time.

---

## Table of contents

1. [What we are building and why](#1-what-we-are-building-and-why)
2. [What you need before starting](#2-what-you-need-before-starting)
3. [Create your AWS account safely](#3-create-your-aws-account-safely)
4. [Understanding regions](#4-understanding-regions)
5. [Launch the backend server (EC2)](#5-launch-the-backend-server-ec2)
6. [Give the server a permanent IP address](#6-give-the-server-a-permanent-ip-address)
7. [Connect to your server over SSH](#7-connect-to-your-server-over-ssh)
8. [Prepare the server](#8-prepare-the-server)
9. [Get your code onto the server](#9-get-your-code-onto-the-server)
10. [Configure the backend](#10-configure-the-backend)
11. [Add the deployment files](#11-add-the-deployment-files)
12. [Run the database migrations](#12-run-the-database-migrations)
13. [Start the backend](#13-start-the-backend)
14. [Deploy the frontend (Amplify)](#14-deploy-the-frontend-amplify)
15. [Connect the two halves](#15-connect-the-two-halves)
16. [Test the whole thing](#16-test-the-whole-thing)
17. [How to deploy changes later](#17-how-to-deploy-changes-later)
18. [Troubleshooting](#18-troubleshooting)
19. [What this costs and how to shut it down](#19-what-this-costs-and-how-to-shut-it-down)

---

## 1. What we are building and why

Chain Reaction has three pieces:

```
   Your players' browsers
            |
            |  https  (normal page loads)
            |  wss    (live game moves)
            v
   +--------------------+          +---------------------+
   |  Next.js frontend  |          |  Express backend    |
   |  AWS Amplify       | -------> |  Docker on one EC2  |
   +--------------------+          +----------+----------+
                                              |
                                              v
                                     +-------------------+
                                     | Supabase Postgres |
                                     | (already yours)   |
                                     +-------------------+
```

Three decisions are already made for you, and here is the reasoning so you are
not just copying commands blindly.

**The backend runs on exactly one server, and it cannot be scaled to two.**
Open `backend/src/index.ts` and you will see a WebSocket server plus a room
reaper and reconnect timers held in the Node process memory. Live games exist
only inside that one process. If AWS ran two copies, a player reconnecting could
land on the copy that has never heard of their game. So: one machine. This rules
out App Runner (it does not support WebSockets at all), Lambda, and load
balanced ECS setups. A plain virtual machine is the correct tool here, not a
downgrade.

**We are not creating a database on AWS.** You already use Supabase Postgres,
and it is already working. Adding AWS RDS would mean paying for and migrating to
a second database for no benefit.

**We are not buying a domain name.** Amplify gives the frontend an HTTPS address
for free. The backend gets its HTTPS address from `sslip.io`, a free public
service explained in step 11.

That last point matters more than it sounds. Browsers block insecure `ws://`
WebSocket connections from a page loaded over `https://`. So the backend must
have real TLS, which means it must have a real hostname. It cannot just be an IP
address.

---

## 2. What you need before starting

- A credit or debit card. AWS requires one to verify your identity even if you
  stay inside the free allowance. You will be charged about 1 USD as a
  verification hold, which is refunded.
- Your Supabase project open in another tab. You will copy four values from it.
- Your code pushed to GitHub.
- Windows 11 (this guide assumes it, since that is what you are on). The `ssh`
  command is already built in, no PuTTY needed.

Open your Supabase dashboard now at <https://supabase.com/dashboard> and collect
these four values into a scratch text file. You will need them in step 10.

| Value | Where to find it in Supabase |
|---|---|
| `DATABASE_URL` | Top bar, **Connect** button, **Transaction pooler** section, port 6543 |
| `DIRECT_URL` | Same **Connect** panel, **Session pooler** section, port 5432 |
| `SUPABASE_URL` | Left sidebar, **Project Settings**, **API**, "Project URL" |
| `SUPABASE_ANON_KEY` | Same page, the "anon" or "publishable" key |

If you already have these working in your local `backend/.env`, just copy them
from there. They are identical.

---

## 3. Create your AWS account safely

Go to <https://portal.aws.amazon.com/billing/signup> and work through the signup
form. Choose the **Personal** account type. At the end it asks you to pick a
support plan; choose **Basic support - Free**.

Account activation sometimes takes a few minutes, and occasionally up to a few
hours. You will get an email when it is ready.

Once you can sign in at <https://console.aws.amazon.com/>, do these two things
immediately. Skipping them is the single most common way beginners get a
surprise bill or a hacked account.

### 3a. Turn on MFA for your root login

Go to <https://console.aws.amazon.com/iam/home#/security_credentials>

Find the **Multi-factor authentication (MFA)** section, click **Assign MFA
device**, and follow the prompts using an authenticator app on your phone
(Google Authenticator, Authy, Microsoft Authenticator, any of them).

Your root account can spend unlimited money and delete everything. A password
alone is not enough protection for that.

### 3b. Create a budget alarm

Go to <https://console.aws.amazon.com/costmanagement/home#/budgets>

Click **Create budget**, choose **Use a template (simplified)**, then **Monthly
cost budget**. Set the amount to something like `10` USD and enter your email.

This does not cap spending. It emails you if you cross the threshold. Set it
anyway. It is the difference between noticing a mistake on day two versus on the
next billing statement.

---

## 4. Understanding regions

AWS runs separate data centres around the world called regions, and most
resources live in exactly one of them. A server created in one region is
invisible in the console when you have a different region selected. This confuses
almost everyone at least once.

Look at the **top right of the console** for a region name, for example
"N. Virginia". Click it and select **US East (N. Virginia) us-east-1**.

Use `us-east-1` for everything in this guide. It is the cheapest region and it
has the widest service support.

If a screen ever looks mysteriously empty, check the region selector first.

---

## 5. Launch the backend server (EC2)

EC2 is the AWS service that rents you a virtual computer. We need one small one.

Go to <https://us-east-1.console.aws.amazon.com/ec2/home?region=us-east-1>

Click the orange **Launch instance** button.

Fill in the form as follows. Anything not mentioned here can be left at its
default.

### Name and tags

Enter `chain-reaction-backend`.

### Application and OS Images

Select **Amazon Linux**, and in the dropdown below it choose **Amazon Linux 2023
AMI**. Make sure the architecture dropdown says **64-bit (x86)**.

An AMI is just a disk image, the starting operating system for your machine.

### Instance type

Choose **t3.micro**.

This gives you 2 virtual CPUs and 1 GB of RAM. That is enough to run the game
server, but it is tight while building the Docker image, so step 8 adds swap
space to compensate. If your game later feels sluggish under real traffic, you
can upgrade to `t3.small` later without rebuilding anything.

### Key pair (login)

This is your password replacement for logging into the server. Click **Create
new key pair**.

- Key pair name: `chain-reaction-key`
- Key pair type: **RSA**
- Private key file format: **.pem**

Click **Create key pair**. Your browser downloads `chain-reaction-key.pem`.

**Move that file somewhere permanent right now**, for example
`C:\Users\devba\.ssh\chain-reaction-key.pem`. AWS keeps no copy. If you lose
this file you lose access to the server and have to start over.

### Network settings

Click the **Edit** button on the right of this section so you can see the
individual fields.

Leave the VPC and subnet as they are. Set **Auto-assign public IP** to
**Enable**.

Under **Firewall (security groups)**, keep **Create security group** selected.
Name it `chain-reaction-sg`. Now set up exactly three inbound rules. There will
already be one SSH rule present; edit it and then use **Add security group rule**
for the other two.

| Type | Port | Source | Meaning |
|---|---|---|---|
| ssh | 22 | **My IP** | Only you can log into the server |
| HTTP | 80 | Anywhere IPv4 (`0.0.0.0/0`) | Needed for the TLS certificate |
| HTTPS | 443 | Anywhere IPv4 (`0.0.0.0/0`) | Your players' traffic |

A security group is a firewall. Anything not explicitly allowed here is blocked.

Setting SSH to **My IP** means only your current home connection can attempt to
log in. If your home IP changes later and SSH stops working, come back and
update this rule. That is a normal thing to do, not a sign something broke.

### Configure storage

Change the default 8 GiB to **20 GiB**, type **gp3**.

Docker images plus swap will not fit comfortably in 8 GiB. Growing the disk
later is possible but annoying.

### Launch

Click **Launch instance** on the right, then **View all instances**.

Wait until the **Instance state** column reads "Running" and both status checks
pass. This takes a minute or two.

---

## 6. Give the server a permanent IP address

By default, an EC2 public IP is temporary. Stop and start the machine and you
get a different one. Since your backend hostname is going to be derived from this
IP, that would break your frontend every time. So we reserve a fixed one.

In the EC2 console, look at the **left sidebar**, scroll to **Network &
Security**, and click **Elastic IPs**. The direct link is
<https://us-east-1.console.aws.amazon.com/ec2/home?region=us-east-1#Addresses:>

1. Click **Allocate Elastic IP address**, then **Allocate**.
2. Your new IP appears in the list. Select its checkbox.
3. Click **Actions**, then **Associate Elastic IP address**.
4. Under Resource type choose **Instance**, pick `chain-reaction-backend` in the
   instance dropdown, and click **Associate**.

**Write this IP address down.** The rest of the guide calls it `YOUR_IP`. As an
example, this guide pretends it is `54.210.11.22`.

One billing note: an Elastic IP is free while it is attached to a running
instance, and costs a small hourly amount when it is allocated but attached to
nothing. If you ever tear down the server, release the IP too. Step 19 covers
this.

---

## 7. Connect to your server over SSH

Open **PowerShell** on your Windows machine (press Start, type PowerShell,
press Enter).

### 7a. Fix the key file permissions

Windows creates downloaded files with permissive access, and SSH will refuse to
use a private key that other users could read. Run these three commands, with
the path adjusted to wherever you saved the `.pem` file:

```powershell
icacls "C:\Users\devba\.ssh\chain-reaction-key.pem" /inheritance:r
icacls "C:\Users\devba\.ssh\chain-reaction-key.pem" /grant:r "$($env:USERNAME):(R)"
icacls "C:\Users\devba\.ssh\chain-reaction-key.pem" /remove "Everyone" "BUILTIN\Users"
```

In order these commands: stop the file inheriting folder permissions, grant read
access to you alone, and strip any leftover group access.

### 7b. Log in

```powershell
ssh -i "C:\Users\devba\.ssh\chain-reaction-key.pem" ec2-user@YOUR_IP
```

The first time it asks "Are you sure you want to continue connecting?", type
`yes` and press Enter.

You should land on a prompt that looks like `[ec2-user@ip-172-31-x-x ~]$`. You
are now typing commands on a computer in Virginia.

If it hangs and eventually times out, your security group SSH rule does not
match your current IP. Go back to step 5 and update it.

---

## 8. Prepare the server

Everything from here until step 14 is typed into that SSH session, not into your
own PowerShell.

### 8a. Add swap space

```bash
sudo dd if=/dev/zero of=/swapfile bs=1M count=2048
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

Swap is disk space the system uses when it runs out of RAM. Compiling your
TypeScript inside Docker can briefly exceed 1 GB, and without swap Linux would
simply kill the build with a confusing "Killed" message. The last line makes the
swap survive a reboot.

Confirm it worked:

```bash
free -h
```

The Swap row should show 2.0Gi.

### 8b. Install Docker and Git

```bash
sudo dnf install -y docker git
sudo systemctl enable --now docker
sudo usermod -aG docker ec2-user
```

`enable --now` both starts Docker and makes it start automatically after a
reboot. The `usermod` line lets you run Docker without typing `sudo` every time.

That last change only applies to new login sessions, so disconnect and
reconnect:

```bash
exit
```

Then from PowerShell again:

```powershell
ssh -i "C:\Users\devba\.ssh\chain-reaction-key.pem" ec2-user@YOUR_IP
```

Verify:

```bash
docker run hello-world
```

You should see "Hello from Docker!". If you instead get a permission denied
error, your reconnect did not take effect, so exit and reconnect once more.

---

## 9. Get your code onto the server

```bash
git clone https://github.com/Dev22603/chain-reaction.git
cd chain-reaction/backend
```

If the repository is **private**, GitHub will ask for a username and password,
and your account password will not work. You need a token instead:

1. Go to <https://github.com/settings/personal-access-tokens/new>
2. Token name: `ec2-deploy`, expiration 90 days.
3. Repository access: **Only select repositories**, and pick `chain-reaction`.
4. Under Permissions, **Repository permissions**, set **Contents** to
   **Read-only**.
5. Generate it and copy the token.

When `git clone` prompts you, enter your GitHub username, and paste the token as
the password.

---

## 10. Configure the backend

Create the environment file that holds your secrets:

```bash
nano .env
```

`nano` is a simple text editor. Paste the block below (right click pastes in
most terminals), then replace every `REPLACE_ME` with your real values from
step 2.

```
NODE_ENV=production
PORT=8080

DATABASE_URL=REPLACE_ME_TRANSACTION_POOLER_URL_PORT_6543
DIRECT_URL=REPLACE_ME_SESSION_POOLER_URL_PORT_5432

SUPABASE_URL=REPLACE_ME
SUPABASE_ANON_KEY=REPLACE_ME

JWT_SECRET=REPLACE_ME_WITH_A_LONG_RANDOM_STRING
JWT_EXPIRES_IN=1d
JWT_ISSUER=chain-reaction-backend
JWT_AUDIENCE=chain-reaction-client

ALLOWED_ORIGINS=http://localhost:3000

ANONYMIZE_LOGS=true
```

To save and exit nano: press `Ctrl+O`, then `Enter`, then `Ctrl+X`.

Three notes on these values.

**`JWT_SECRET` must be at least 32 characters.** Your `src/constants/config.ts`
refuses to start in production otherwise, which is a good safety check. Generate
a proper one by running this on the server and pasting the output:

```bash
openssl rand -base64 48
```

**`DATABASE_URL` and `DIRECT_URL` are different on purpose.** The app uses the
transaction pooler on port 6543 for normal queries, and the Prisma CLI needs the
session pooler on port 5432 for migrations. Copy both exactly as Supabase shows
them, including the `?sslmode=` part at the end.

**`ALLOWED_ORIGINS` is a placeholder for now.** You do not know your frontend
URL yet. Step 15 comes back and fixes this. If you leave it wrong, the browser
will block every request with a CORS error.

Finally, protect the file from being read by other accounts on the machine:

```bash
chmod 600 .env
```

---

## 11. Add the deployment files

You need three small files. Two describe how to run the app, and one keeps
secrets out of the Docker image.

### 11a. Work out your free hostname

Your backend needs an HTTPS hostname, and `sslip.io` provides one for free with
no signup. It is a public DNS service that resolves any IP address encoded into
the hostname itself.

Take your Elastic IP and replace the dots with dashes, then add `.sslip.io`:

```
54.210.11.22   ->   54-210-11-22.sslip.io
```

That hostname already points at your server. There is nothing to register.

**Write your version down.** The guide calls it `YOUR_HOST` from here on.

### 11b. The Caddyfile

```bash
nano Caddyfile
```

Paste this, with your own hostname:

```
54-210-11-22.sslip.io {
  reverse_proxy api:8080
}
```

Caddy is a small web server. Those two lines make it obtain a real TLS
certificate from Let's Encrypt automatically, renew it forever, and forward
traffic to your Node app. It passes WebSocket upgrade requests through without
any extra configuration, which is exactly why it is here instead of an AWS load
balancer.

Save with `Ctrl+O`, `Enter`, `Ctrl+X`.

### 11c. The compose file

```bash
nano compose.yml
```

```yaml
services:
  api:
    build: .
    env_file: .env
    restart: always
  caddy:
    image: caddy:2-alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile
      - caddy_data:/data
    restart: always
volumes:
  caddy_data:
```

Reading that out loud: run two containers. `api` is built from your Dockerfile
and reads your `.env`. `caddy` is the public entry point holding ports 80 and
443. `restart: always` brings both back automatically if they crash or if the
server reboots. The `caddy_data` volume stores the TLS certificate so it is not
re-requested on every restart, which matters because Let's Encrypt rate limits
repeated requests.

Notice that `api` has no `ports` section. It is reachable only by Caddy, on the
private network Docker creates between the two containers. Nothing on the public
internet can reach your Node process directly.

### 11d. The dockerignore

```bash
nano .dockerignore
```

```
node_modules
dist
.env
.git
```

Your `Dockerfile` contains `COPY . .`, which without this file would copy your
secrets straight into an image layer. The running container still gets its
configuration through `env_file`, so nothing breaks.

---

## 12. Run the database migrations

This applies your Prisma schema to the Supabase database. Do it before starting
the app, because the app expects the tables to exist.

```bash
docker compose build
```

The first build takes a few minutes. It downloads Node, installs your
dependencies, and compiles TypeScript.

```bash
docker compose run --rm api npx prisma migrate deploy
```

`run --rm` starts a throwaway container, runs one command, and deletes the
container afterwards. You should see your migrations listed as applied.

Note the deliberate use of `migrate deploy` rather than `migrate dev`. The
`deploy` variant only applies existing migration files and never generates new
ones or resets data. Never run `migrate dev` or `db:reset` against production.

---

## 13. Start the backend

```bash
docker compose up -d
```

`-d` means detached, so it keeps running after you disconnect.

Watch the logs for a few seconds:

```bash
docker compose logs -f
```

You want to see your Winston log line about the server running, and Caddy
reporting that it obtained a certificate. Press `Ctrl+C` to stop watching (this
stops the log view, not the containers).

Now test it from your own machine. Open a **new PowerShell window** on Windows:

```powershell
curl https://YOUR_HOST/health
```

A JSON response means your backend is live on the public internet with valid
HTTPS. If you get a certificate error, wait 30 seconds and retry, since Caddy may
still be finishing the handshake with Let's Encrypt.

---

## 14. Deploy the frontend (Amplify)

Amplify is the AWS service for hosting web frontends. It connects to GitHub,
builds on every push, and serves the result over HTTPS.

Go to <https://us-east-1.console.aws.amazon.com/amplify/apps>

Click **Create new app** (or **Deploy an app** if the page is empty).

### Step 1, source

Choose **GitHub** and click **Next**. A GitHub authorisation window opens. Grant
access to the `chain-reaction` repository.

Back in Amplify, pick:
- Repository: `chain-reaction`
- Branch: `main`

Tick the checkbox labelled **My app is a monorepo**, and in the box that appears
enter:

```
frontend
```

This is essential. Your repository root has no `package.json`, so without this
Amplify has no idea where the app lives and the build fails immediately.

Click **Next**.

### Step 2, build settings

Amplify detects Next.js and fills in the build commands. Leave them alone.

Scroll down to **Advanced settings** and expand it. Under **Environment
variables**, add these four, one row at a time. Replace `YOUR_HOST` with your
sslip.io hostname from step 11a.

| Key | Value |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://YOUR_HOST` |
| `NEXT_PUBLIC_WS_URL` | `wss://YOUR_HOST` |
| `NEXT_PUBLIC_SUPABASE_URL` | your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your Supabase anon key |

Two easy mistakes here. The WebSocket one is `wss://`, not `ws://` and not
`https://`. And neither value has a trailing slash.

Anything starting with `NEXT_PUBLIC_` is compiled into the JavaScript your
players download, so it is public by definition. That is fine for these four.
Never put a secret behind that prefix.

Click **Next**, review, then **Save and deploy**.

### Step 3, wait

The build takes about five minutes. When it finishes you get a URL like:

```
https://main.d1a2b3c4d5e6f7.amplifyapp.com
```

**Copy it.** That is your live site.

---

## 15. Connect the two halves

Your backend is currently configured to reject requests from your frontend,
because you set `ALLOWED_ORIGINS=http://localhost:3000` back in step 10. Fix it
now.

Back in your SSH session:

```bash
cd ~/chain-reaction/backend
nano .env
```

Change that one line to your real Amplify URL:

```
ALLOWED_ORIGINS=https://main.d1a2b3c4d5e6f7.amplifyapp.com
```

No trailing slash. The origin check is an exact string comparison, so
`https://example.com/` does not match `https://example.com`.

Save, then restart so the app picks up the new value:

```bash
docker compose up -d
```

Compose notices the configuration changed and recreates the container. This is
the normal way to apply an env change, and it takes a couple of seconds.

---

## 16. Test the whole thing

Open your Amplify URL in a browser and check, in order:

1. **The page loads.** If not, the problem is the frontend build.
2. **Open developer tools with F12 and look at the Console tab.** Red CORS
   errors mean `ALLOWED_ORIGINS` does not match exactly. Compare character by
   character.
3. **Log in with Google.** This exercises Supabase auth plus your backend JWT
   issuing.
4. **Create a game room.** This proves HTTP requests and the database work.
5. **Open the same room in a second browser window and play a move.** This is
   the real test. If the move appears in both windows, your WebSocket connection
   over `wss://` is working, which was the hardest part of this whole setup.

For step 5 you can also confirm it in the **Network** tab of developer tools.
Filter to `WS` and you should see one connection with status 101, which is the
HTTP status code for a successful protocol upgrade.

---

## 17. How to deploy changes later

**Frontend** deploys itself. Push to `main` and Amplify rebuilds within a few
minutes. You can watch progress in the Amplify console.

**Backend** is manual, three commands over SSH:

```bash
cd ~/chain-reaction/backend
git pull
docker compose up -d --build
```

If that change included a new Prisma migration, run this between the pull and
the up:

```bash
docker compose run --rm api npx prisma migrate deploy
```

Be aware that rebuilding restarts the Node process, which disconnects everyone
currently playing. Your graceful shutdown handler closes sockets cleanly with
code 1001, so clients are told the server is going away rather than just seeing
the connection drop. Still, deploy when nobody is mid game.

---

## 18. Troubleshooting

**Start here for anything backend related:**

```bash
cd ~/chain-reaction/backend
docker compose ps          # are both containers actually up?
docker compose logs api    # what did the Node app say?
docker compose logs caddy  # what did the TLS layer say?
```

| Symptom | Likely cause and fix |
|---|---|
| SSH times out | Security group SSH rule points at an old IP. Edit it in the EC2 console to your current My IP. |
| `docker compose build` prints "Killed" | Out of memory. Confirm swap is on with `free -h` and redo step 8a if it is missing. |
| Caddy log says it cannot obtain a certificate | Port 80 is not open to the world in your security group, or you mistyped the hostname in the Caddyfile. Both are needed for the Let's Encrypt check. |
| Site loads but every request fails with a CORS error | `ALLOWED_ORIGINS` mismatch. Must be the exact Amplify origin, https, no trailing slash. |
| Page works but games never update | WebSocket problem. Check `NEXT_PUBLIC_WS_URL` starts with `wss://`. Note that changing an Amplify env var requires a redeploy to take effect, since it is baked in at build time. |
| Backend will not start, logs mention JWT_SECRET | Your secret is under 32 characters or still the placeholder. Generate one with `openssl rand -base64 48`. |
| Prisma cannot reach the database | Wrong pooler URL or port. Runtime uses 6543, migrations use 5432. Check the `?sslmode=` parameter survived the copy paste. |
| Amplify build fails instantly, no package.json | The monorepo app root is not set to `frontend`. Fix under App settings, Build settings. |
| Everything worked yesterday, nothing works today | Check the instance is still running in the EC2 console, and that you are looking at the `us-east-1` region. |

To restart everything from scratch:

```bash
docker compose down
docker compose up -d
```

---

## 19. What this costs and how to shut it down

Rough monthly estimate at low traffic:

| Item | Cost |
|---|---|
| EC2 t3.micro, running all month | about 7.50 USD |
| 20 GiB gp3 storage | about 1.60 USD |
| Elastic IP, while attached to a running instance | free |
| Amplify hosting at low traffic | under 1 USD |
| Supabase free tier | free |

Roughly 10 USD per month. New accounts often have free tier credit that covers
part of this, but the terms have changed several times recently, so check
<https://console.aws.amazon.com/costmanagement/home> rather than trusting any
guide, including this one.

**To pause and stop paying for compute**, go to the EC2 instances list, select
the instance, and choose **Instance state**, **Stop instance**. Storage still
bills, and the Elastic IP starts billing a small amount because it is no longer
attached to something running. Start it again later and your containers come
back automatically thanks to `restart: always`.

**To delete everything permanently**, in this order:

1. EC2 instances list: select the instance, **Instance state**, **Terminate
   instance**.
2. Elastic IPs page: select your IP, **Actions**, **Release Elastic IP
   addresses**. Forgetting this leaves a small charge running forever, and it is
   the most common cause of surprise bills on otherwise empty accounts.
3. Amplify console: your app, **App settings**, **General**, **Delete app**.
4. Check <https://console.aws.amazon.com/costmanagement/home> a day later to
   confirm nothing is still accruing.

---

## Appendix: things deliberately left out

This setup is intentionally small. Here is what is missing and the signal that
tells you it is time to add it.

- **No load balancer or auto scaling.** Adding a second instance would break
  live games, because game state lives in the memory of one process. The
  prerequisite is moving room state into Redis. Do that first, then revisit.
- **No automated backend deploys.** Add a GitHub Action when running three SSH
  commands starts to annoy you.
- **No monitoring or alerting.** Add CloudWatch or an uptime checker when you
  have real users who would notice an outage before you do.
- **No staging environment.** Add one when a broken deploy would actually cost
  you something.
- **Backups are whatever Supabase gives you.** Check what your plan includes
  before you have data worth keeping.

A related note: `backend/fly.toml` exists in this repository, so this project was
set up for Fly.io at some point. On Fly the entire backend deployment is
`fly deploy`, with no server to manage, no Caddy, and WebSockets supported
directly. If AWS is not a hard requirement for you, that route is considerably
less work to run over time.
