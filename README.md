# Blackbox • QNX 8.0 incident replay

A browser-based host tool for engineers debugging blocked threads on QNX OS 8.0. Turn text from pidin into an interactive wait graph, hear when a cycle first appears, and distinguish the threads in a possible cycle from those waiting upstream.

[Launch Blackbox](https://jefftrojan.github.io/blackbox-qnx/) · [Five-minute codelab](https://jefftrojan.github.io/blackbox-qnx/tutorial.html)

## Run on the host

Use Python 3 and a modern browser on macOS, Linux or Windows. The static ES modules and Web Audio implementation require no package install or compilation. From the repository root run

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open http://127.0.0.1:8765/ and enable Pulse. Replay the synthetic warehouse rover incident, switch to Wait graph and scrub to +40 ms. Planner and map-cache form the first candidate cycle. At +80 ms four more threads depend on it. Remove telemetry's wait in simulation, then restore and try planner instead. Export the original analysis as JSON. Import examples/workers.pidin to see an explicit mutex cycle and an ambiguous IPC target.

Run the analysis tests with Node.js 20 or later using `node --test test.mjs`.

## Capture on the target

Use an existing QNX SDP 8.0 QEMU guest or QNX 8.0 hardware with pidin, sh and sleep. Copy capture.sh to a writable directory on the target. No compiler or target agent is needed.

```sh
sh capture.sh 5 > capture.txt
```

Transfer capture.txt to your host and click Import pidin. A single plain pidin snapshot also works. The collector uses `pidin -F "%a %b %28n %p %J %B"`. Keep headers between samples or insert lines starting with @@. Sample labels are descriptive and playback advances every 1.5 seconds. The browser analyzes locally. Reports contain the source rows.

## What to verify

- core.mjs parses the [QNX 8.0 pidin default columns](https://www.qnx.com/developers/docs/8.0/com.qnx.doc.neutrino.utilities/topic/p/pidin.html). SEND and REPLY name a PID. RECEIVE names a channel. MUTEX can identify an owner as PID-TID with a lock count. Unknown owners, addresses, verbose IPC fields and non-unique targets are left unresolved.
- analyze follows at most one outgoing resolved wait per thread, identifies repeated vertices, then classifies inbound chains. IPC targets are inferred only for a single visible thread. A process may have other workers. pidin samples are non-atomic. A cycle is a lead to investigate, never proof of deadlock. Check skipped rows and corroborate on target.
- app.mjs renders the evidence, the Domino upstream counts and a Pulse cue per snapshot. Upstream waits add up to six low beats. Simulation removes one graph edge without changing the input. rover.mjs supplies an original schematic solely for the built-in scenario.
- Both bundled files are synthetic. Testing was on the host with documented formats. The target collector has not been run on a QNX guest. Limits are 300 samples, 600 threads per sample and 4 MB for file imports. Small scoped captures work best.

MIT licensed. Built for the QNX Global Hackathon, Developer Tooling & Host Tools.

## Optional investigator

Run `node investigate.mjs examples/rover.pidin` to extract the first cycle and peak upstream count. With MISTRAL_API_KEY set in your host environment, add `--mistral` to request a short interpretation. Only numbered thread aliases, inferred flags, wait states, source line numbers and counts are sent to the API. Review the local output first. Model commentary may be wrong and never changes the graph. The web app has no external model dependency.
