# Some assembly required

How [Roomkit](https://github.com/smakosh/roomkit) was built, from the first prompt on October 10 to the open-source release on December 27, 2026. Roomkit furnishes your home with real IKEA pieces and lets you walk through it in 3D.

**[Open the slides](https://smakosh.github.io/roomkit-build-story/)** · [How it works](https://smakosh.github.io/roomkit-build-story/architecture.html) · [Model benchmark](https://smakosh.github.io/roomkit-build-story/benchmark.html)

![A living room with its furniture hanging in the air, next to the words Some assembly required](img/og.jpg)

Use the arrow keys or swipe, press `o` for the contents and `f` for full screen. On a phone the slides become one long page. Every slide has its own link, for example [`#bill`](https://smakosh.github.io/roomkit-build-story/#bill).

## Where the numbers come from

`scripts/count.py` reads the logs of [Empryo](https://empryo.com), the app the agents ran in, and writes [`data/numbers.json`](data/numbers.json). It only keeps counts and dates. Everything stops on December 27, 2026, at 07:00 in Sweden.

- **Time** is how long an agent worked on each prompt, waiting for its own builds and tests included.
- **Prices** are list prices per token. The script checks that they add up to the cost in the log, turn by turn. The agents ran on a Claude subscription, so that part was never charged by the token.
- **LLM Gateway** is what the key was charged. The catalog scripts print their own totals, and the rest is the difference to the key's usage. The key has been removed since.
- **The reviewer** is a second agent that checks the work when a goal is reported as done. Its verdicts are written into the script by hand, from its answers.

Not counted: the subscription itself, working on this version of the slides, and trying out the app in October and November on keys that no longer exist. An earlier version of the slides also counted October 13. That was a question about a different app, so it is gone.

The benchmark is from October 12 and describes the app as it was then.

## Build it

```bash
ROOMKIT=../roomkit python3 scripts/count.py   # data/numbers.json, needs the logs
ROOMKIT=../roomkit sh scripts/art.sh          # pictures and the form, drawn by Roomkit's own code
python3 scripts/build.py                      # index.html and architecture.html from src/
```

The line drawings, the rooms and the form on slide 6 are made by the furniture engine of the app. The videos are recordings of the app.

## Credits

Roomkit is a fan project and is not affiliated with or endorsed by Inter IKEA Systems B.V. Product names, product photos and manuals are theirs. The film uses "Meatball Parade" by Kevin MacLeod ([incompetech.com](https://incompetech.com)), CC BY 4.0. The typeface is Noto Sans, under the [SIL Open Font License](fonts/OFL.txt).
