"""Minimal TCP relay: 0.0.0.0:8000 -> sm-ai-svc:8000 (no logging of payloads). Holds no model, no credentials."""
import asyncio
TARGET=("sm-ai-svc",8000)
async def pipe(r,w):
    try:
        while (d:=await r.read(65536)): w.write(d); await w.drain()
    except Exception: pass
    finally:
        try: w.close()
        except Exception: pass
async def handle(cr,cw):
    try: sr,sw=await asyncio.open_connection(*TARGET)
    except Exception: cw.close(); return
    await asyncio.gather(pipe(cr,sw),pipe(sr,cw))
async def main():
    s=await asyncio.start_server(handle,"0.0.0.0",8000)
    async with s: await s.serve_forever()
asyncio.run(main())
