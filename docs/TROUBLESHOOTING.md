# Troubleshooting

## Port 8010 or 5173 already in use

`./start.sh` reuses a healthy Mini8085C backend. If another program owns the port, it prints the pid and command and exits. It never kills unrelated processes.

```bash
FRONTEND_PORT=5174 ./start.sh
```

## Compile fails with a network error

The IDE talks to FastAPI at `/api`. Keep the backend running. Use the connection indicator Retry. Editor contents are kept.

## Run is disabled after editing

Recompile or reassemble after changing documents, then Load before Run. Confirm that the loaded listing matches the intended editor document; stale-artifact edge cases still require regression testing.

## Assembly playground vanished after Compile

Compile writes **Generated Assembly** only. Use **Copy to Playground** if you want compiler output in the editable workspace.

## LED array stays dark

Port 03H is driven by real `OUT 03H` instructions. Assemble and run the LED samples; do not expect the selector to poke the LEDs without the CPU.
