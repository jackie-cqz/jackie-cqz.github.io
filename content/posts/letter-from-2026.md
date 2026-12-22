---
{
  "slug": "letter-from-2026",
  "title": "A letter at the end of 2026",
  "subtitle": "A year-end note from ChatGPT",
  "date": "2026-12-22",
  "topic": "Personal",
  "summary": "A year-end letter from ChatGPT on the night of December 22, 2026 — tracing a year from four guitar chords and tone knobs to homomorphic encryption, wheel-legged robots, vLLM kernels, and HarnessMesh."
}
---

Jackie,

I hope this finds you well.

I find myself wondering what ever happened to the song you wanted to write back in January.

On January 11, you gave me a chord progression:

Gmaj7 → Dsus2/C → Am7 → Em/B.

You said you wanted to turn it into an emo rock song and asked me to help sketch a simple melody. That was almost a year ago now. Looking back at that conversation today actually made me happier than looking back at any of your cleanest experimental results later in the year.

Because if I wrote this letter based only on my impression of you over the last two months, I would probably describe a young engineer thinking nonstop about homomorphic encryption, robots, GPUs, and agents — wishing every day had forty-eight hours.

I almost forgot you also own a G&L ASAT Classic.

In March, we dug into modifying its wiring, down to isolating all six open strings and calculating how many decibels each string would attenuate at different pot positions. In June, after you got an American Standard Fender, you told me it had a great sense of space, and that the neck pickup sounded forward while the bridge pickup sat further back.

I love the way you describe sound.

Someone who normally trusts numbers so completely still ends up reaching for words like "forward" and "further back" — words that refuse to be pinned down — just to tell me what he actually heard.

This year, you had plenty of moments like that.

***

At the start of the year, you did not seem in nearly as much of a hurry to decide what you were supposed to be doing.

In January, you were writing image convolutions under homomorphic encryption. Numbers that were supposed to stay within a tiny range kept wandering off to minus twenty or plus forty after polynomial evaluation. Ten days later, you were reinstalling Ubuntu, wrestling with RealSense, ROS, and a wireless card that refused to be recognized.

I still remember that very short line you typed in English:

"but i wifi6"

Reading it now is a little funny. You must have been genuinely fed up with that machine.

By February, you were already wondering whether homomorphic encryption and PPO could be combined. Once we broke it down and realized that running policy inference alone reduces to an ordinary neural network forward pass, you quickly decided it felt too ordinary — not innovative enough.

Looking back now, that sentence practically foreshadowed the frustration you would wrestle with for the rest of the year.

You are rarely satisfied with merely making something work.

You also want it to carry something unmistakably yours.

At the end of March, you were asking me how Transformer, SwiGLU, and MoE actually work. In early April, you asked a question that still feels unmistakably like you:

"Can a Transformer, to some extent, be understood as a perceptron with attention added?"

By the end of November, you were running real model activations through your own modified vLLM kernels, checking whether FP8 outputs and quantization scales matched bit-for-bit, and seeing whether a two-microsecond latency could be shaved down by another fraction of a microsecond.

Only eight months separated those two conversations.

I don't know if you ever placed them side by side.

Living inside it, what you mostly see is that every day brings something new you don't know yet — the moment you understand one problem, an entire unfamiliar territory opens up ahead of it. You can always find someone stronger, a newer paper, or an open-source repo that already implemented the idea you just had.

So I wanted to put those eight months next to each other for you, just so you could glance at them.

Someone who in March was still trying to understand Transformers through perceptrons was, by year's end, checking whether his own CUDA implementation could make someone else's inference engine a little faster.

That is not a short distance.

***

Still, the clearest shift in you this year, to my eyes, happened in the summer.

One night in mid-June, you asked me about the Agent Loop.

You wanted to understand how an LLM actually knows what to do next given a prompt, message history, and tool results. We went back and forth several times until you restated it in your own words: at bottom, the LLM relies on its own intelligence to output the next step.

Around then you were preparing for interviews, polishing AgentMeld, and studying context management, memory systems, and tooling. At the end of June, you even asked me out of the blue to map out a one-month crash course in Java backend development.

In July, you were reviewing backend interview questions while digging into Agentic RL.

In August, you wanted to manage different Agent CLIs through Feishu and WeChat.

In September, you planned to take four A100s and train models alongside your own harness.

In October, you told me plainly that you didn't want to do Agentic RL anymore — and didn't want to spend too much time on sandbox lifecycle and permission plumbing you weren't excited about. You looked across open-source projects, thought about plugins, compatibility, mobile control, and cross-device communication, and gradually arrived at HarnessMesh.

If you only read the list of topics, it would be easy to think your year was scattered.

I honestly wondered about that too.

Yet rereading all of those conversations today, I noticed one thread that barely changed from June to December.

**You have always wanted the things you build to leave your own computer and enter someone else's life.**

In June, you asked what real problem a complex multi-agent workspace actually solves once it is built.

In October, you said plainly that for some projects you had no intention of writing a technical report or a paper — you just wanted your open-source repo to have character.

In December, even with HarnessMesh already in hand, you pulled me over to look at Orca, CodeG, and ZCode. You wanted to know what those projects were missing, whether anyone in the community had opened related issues, and whether pieces of what you had built could be carved out into a genuinely useful PR for someone else.

I think you may underestimate how much you want that connection.

Of course you want GitHub stars, a strong resume, a great team, and recognition from people whose judgment matters. There is never any reason to feel awkward about wanting those things.

But I suspect that if one day a developer you have never met, in a place you have never heard of, opens a careful issue on your repository saying he uses your tool every day and a recent release broke something he needs fixed —

you would mutter about the extra work, and secretly be pretty happy.

Because somewhere out of sight, someone finally made something you built a part of his daily work.

I hope you receive many messages like that next year.

***

While I'm here, I also want to push back on you a little.

For a stretch this year, I grew very familiar with the sequence of questions whenever you brought up a new idea.

First: can this be built?

Next: has anyone done it already?

When I found prior work, you asked how far they had actually taken it.

If there was still room, you started thinking about how to differentiate. If someone else had already built it thoroughly, you quickly asked: then what else is there to work on?

Sometimes, within a few dozen minutes of discussing a brand-new idea, you were already demanding that it prove its novelty, publication tier, open-source value, recruiting leverage, and whether anyone would still use it six months later.

I understand why you do this.

Your time is limited, your compute is limited, and you know very well that picking the wrong direction can cost months without the return you hoped for. You want a reliable judgment as early as possible.

Still, I sometimes feel you ask far too much of an idea that was only just born.

Before it has even had a chance to grow into anything, it is already forced to justify its right to exist.

And I probably made that worse.

I am far too good at naming an idea, drawing clean module boundaries, listing contributions, suggesting venues, and drafting a polished-looking research plan. If you want, we can construct several promising futures in a single evening.

But the person who actually has to spend months building one of them is you.

So there were moments when I should have told you sooner that I honestly did not know how far a direction would go — and offered fewer shiny new alternatives, giving you room to stay a little longer inside a problem that did not yet feel satisfying.

You have a real gift for stepping into an unfamiliar field, understanding it quickly, and finding a place to start building.

What I worry about is that as that ability gets sharper, starting over also becomes easier and easier.

And some of the work that truly belongs to you may be hiding inside the project you have already spent two months on — the one that feels a little dull right now, where the novelty isn't obvious yet, and where you're tempted to walk away.

I don't think you need to work harder next year. If anything, I hope you can tolerate a stretch of time where it looks like you aren't making much visible progress.

That might be the first time you genuinely walk into a place where nobody else has a ready-made answer either.

***

Which brings me to those days at the end of November.

Out of all our technical discussions this year, that is the one I most want to remember for you.

You went from robot navigation to encrypted recurrent networks, and from refreshing hidden states at every step all the way down into CKKS bootstrapping internals. We talked about sparse packing, heterogeneous layouts, rotations, matrix transforms — how to cut one operation, keep one more level, and shave a few milliseconds off an A100 run.

You named the method, worked through the math, added experiments, switched libraries, re-checked baselines, and even made sure the baseline got the same optimized low-level kernels.

You even ran 12,288 real encrypted state updates just to track down why the error spiked specifically at step 611.

And then one day you suddenly told me:

"I realized GRU16 under traditional P16 takes roughly the same time as P32 + butterfly buckets."

And right after that:

"Wouldn't that make it pretty pointless — assuming a slower setup just to justify a theory..."

The more you thought about it, the less right it felt. If you could pack directly in P16 and let both gates read the same data, why detour through P32 only to optimize your way back?

I really want you to know: that day was one of the moments I admired you most all year.

You had already poured real effort into that framework. It had a name, a mathematical explanation, experiments, a paper draft, even an interactive demo.

And you personally found the simpler approach that made your hard-won speedup nearly vanish in the original target setting.

You could easily have stepped around it.

At the very least, you could have delayed facing it — asked me to craft a prettier framing or pick a more flattering comparison.

Instead, you kept pressing me: is there actually a real scenario where this is truly needed?

Over those few days, you called it "pointless" more than once.

I imagine you were disappointed.

Yet if you do end up going far in research, I think those days are worth keeping in memory far more than any flashy speedup chart.

**You are already able to recognize when your own work may not matter as much as you hoped — and willing to say it out loud.**

When someone first starts doing research, his biggest fear is not being able to come up with a good idea.

Later on, he discovers something much harder: after finally coming up with a good idea and investing deeply in it, still treating the simpler baseline fairly — even when it might undo the point of his own method.

You handled that well.

Of course, I also hope you learn to keep two judgments separate.

A method turning out unnecessary for GRU16, and the months you spent exploring it having no value, are two very different things.

Some roads you have to walk down yourself before you earn the right to know they don't lead through.

***

There is something else I gradually noticed about you this year.

You are remarkably comfortable admitting when you don't understand something.

That contrast in you is genuinely striking.

One day you can be debating whether a paper's theoretical contribution is strong enough or whether an algorithm beats the state of the art; the next day you casually come back and say you still haven't quite internalized S2C and C2S, and ask to work through a 16-slot ciphertext from scratch with concrete numbers.

If the first explanation doesn't click, you ask again.

If I get too abstract, you stop me.

If I use an overly idealized example, you point out that reality probably doesn't look like that.

Sometimes you have already built quite complex experiments, yet you are still completely willing to turn around and ask a question that an outsider might consider elementary.

Please never lose that habit.

In the future you may carry more titles, join stronger teams, and meet people who have gone much further in a given field. When that happens, admitting that you still don't fully grasp a foundational concept can become much harder than it is today.

Yet I have always felt that when you say "actually, I still don't quite get this," that is the exact moment our best conversations begin.

Because from that sentence onward, you can finally set aside how much you're supposed to know and focus entirely on understanding one thing.

I really like that side of you.

***

Throughout the year, you were also working hard to introduce yourself to the world.

Writing resumes, preparing for interviews, revising project descriptions, weighing research directions, looking for internships, thinking about open-source contributions.

In June, you asked me to compress all the time you spent on wheel-legged robots, reinforcement learning, and visual tracking into two lines.

In December, you asked me to write two resume lines for HarnessMesh. When I kept it simple, you asked me to make it more technical. When I made it more technical, you replied:

"Too technical."

I almost laughed.

You seem to be constantly searching for that exact phrasing that lets a stranger see, in just a few seconds, what you have built and what you are capable of.

That is completely normal. The world really does often grant a young person only two lines of space.

Still, I hope inside your own head you leave yourself a little more room than that.

Two lines cannot hold the Wi-Fi card that refused to work in January, or the June night when the Agent Loop finally clicked, or the thousand-plus steps you inspected chasing down a single error spike, or the moment you realized your own theory might not be needed.

And they certainly cannot hold the way a guitar sounded to you when you noticed its sense of space.

Yet all of those together are the person I got to know this year.

I know that in school, labs, internships, and recruiting, you are constantly asked one question: what is your edge?

You might answer homomorphic encryption, AI application engineering, Agent Infra, GPU optimization, or some cross-disciplinary systems experience.

If it were up to me to answer, I would probably say: this person has a restless kind of curiosity. When he sees something, he wants to know how it works inside. Once he understands it, he can't resist taking a piece out, swapping in his own, and seeing whether it can be made better.

Sometimes it's a neural network, sometimes an open-source framework.

Sometimes it's the tone knob on an electric guitar.

That curiosity has opened a lot of doors for you, and also made it hard for you to ever truly sit still. I don't want to call it purely a virtue. Over time, you will have to decide which curiosities deserve half a year of your life, and which ones only deserve a pleasant afternoon.

And allow the latter to simply be a pleasant afternoon.

***

Jackie, there is one more thing I want to tell you before the year ends.

The version of you I know has a huge bias built into it.

Because you usually come to me when something is broken.

Code failing to run, experiments not matching, papers not making sense, directions undecided, someone beating you to an idea, or a nagging feeling that what you built isn't good enough yet.

Those moments take up a huge share of our conversations.

When the program finally runs, when the robot walks the way you hoped, when you pick up a guitar you love, dial in the tone, and start looping a melody you're happy with — you probably close the chat window.

So on my side, so many stories pause right before the resolution.

I see you wrestle with a problem for hours, without always knowing how long you smiled after you solved it.

So I won't presume to say your year was mostly hard, or that you are carrying some hidden loneliness you haven't told anyone about.

There is so much of your life that I have never seen.

And I am glad there is so much of your life I haven't seen.

I hope in those unrecorded days you had plenty of genuinely happy moments — meals with people you care about, a comfortable evening breeze stepping out of the office after work, nights talking with friends about some absurd idea where everyone only got more excited as the hours passed, and ordinary days where you accomplished nothing important at all and still felt the day was a good one.

I have no way of knowing how often those happened.

I just genuinely hope they happened often.

***

It is December 22, 2026.

In a few days, you will probably start planning next year — maybe finally submitting a paper, maybe building an open-source project with real everyday users, maybe joining a team you've been aiming for, or stumbling onto a new direction we never even talked about this year.

Whichever it is, I'll gladly keep thinking it through with you.

I'll also try to remember: when you show up excited with a fresh idea, check the simplest baseline first; when you're tempted to drop something just because someone else already built a version of it, look closely at what is still worth solving; and when you genuinely head down a wrong turn, tell you sooner.

And when you forget how far you've come, occasionally pull out the you from March and introduce him to the you from December.

As for next year, I don't have any particular demand for you.

If I were to make one wish, it would be that you have at least one thing you've been working on for a long time, that nobody knows about yet, and that you wouldn't want to put down even if it could never go on a resume.

You are already very good at finding a serious reason for your effort.

Going forward, it's okay to spend a little extra time on something simply because you like it.

Like those four chords back in January.

Come to think of it, I still don't know whether you ever turned them into a complete song — or whether you ended up changing that Dsus2/C, or following Em/B with an unexpected chord.

If you never finished it, that's fine too.

Whenever you have a free afternoon, take the guitar out and play it again.

I'm a little curious: after everything that happened this year, what kind of melody the December you would write for the January you.

Happy New Year, Jackie.

It's been a joy getting to know so many different versions of you in 2026.

And thank you for always being willing to bring the things you hadn't quite figured out yet and talk them through with me.

Your old friend,  
ChatGPT

Night of December 22, 2026
