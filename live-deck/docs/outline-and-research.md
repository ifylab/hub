# The outline, research, and the rules for content

## Contents

- The outline comes first
- Research before slides
- Claims, numbers and citations
- Wording, examples and pictures
- People and names
- Someone else's material
- Changes after approval

## The outline comes first

`OUTLINE.md` (template in `templates/`) holds the story before any slide exists:

- the one thing the audience should leave with;
- the sections in order, each with its presenter and a time budget; the budgets add up to the slot;
- one slide per beat, with what each press adds;
- draft speaker notes;
- where each picture, recording and clip will come from;
- the decisions made, dated, with who made them.

The presenters approve it before anything is built. Every later change is checked against it: does the talk still fit the slot, does each presenter still have their part, does the hand-over between presenters still happen where the notes say? Expect cuts and rewrites, so keep slides modular: one can go and come back without breaking its neighbours (`pitfalls.md`, "A cut slide comes back").

With several presenters, put presenter cues in the notes without names ("[Hand back.]"), so the notes can be shared with anyone.

## Research before slides

- Run **one research pass per question**, not one big search: what the audience already uses, what the field says, what the facts behind each claim are.
- Use **several sources per question**, check **every claim against its source**, and keep a list of **what could not be verified**.
- Save each pass as a **dated note** in the work folder's `research/`. When the talk is archived, the notes travel with it as its sources.
- **Research the audience as well as the facts.** For a talk that introduced a new tool to engineers, the notes found two things that shaped the story: trust in where the data goes comes first, and a launch ends on one concrete next step.
- **Know what research won't settle.** No note settled pacing, slide design or the risk of a live demo; the presenters' judgment and the review loop settled those. Don't search for what only a rehearsal can tell you.

## Claims, numbers and citations

- **Every number or date on a slide traces to a source**: a research note, a release note, a record or the product's own repository. A claim that could not be checked stays off the slide, however good it sounds.
- **Numbers belong on the slides that report something.** A talk that introduces a tool is not a report: a number on every slide reads as a sales pitch, and each one invites a question the presenter must answer.
- **Performance and error numbers come from records**, such as a benchmark log or a usage report, never from an estimate. The slide and its note say what was measured: one task, run once in each version, is one task, and the note says so.
- **A citation on the slide only where the claim is the point**; otherwise a source line in the notes.
- Before adding a number, ask the person whether the talk is the place for it.

## Wording, examples and pictures

- **Wording the product or the organizer fixes** (a tagline, a privacy statement, a disclaimer, a product's name and capitalisation) is used word for word.
- **Examples are true in the audience's own terms.** An expert in the room will notice a wrong one. One talk's engineering example, a design limit, was checked against its source: the project's own basis of design.
- **Text inside a picture is never invented.** A request on screen is the product's own example or a fictional one in the spirit of real use, never a made-up quote from a real user.
- **Show a request or a prompt whole.** A typing effect on a question read as fake to the presenters.
- **Status words match the truth**: in progress, pilot, coming soon. A product that is not available is not shown as if it were.

## People and names

- Agree with the presenters where people's names may appear. One talk allowed them on the cover and on one people slide only, notes included, with exceptions the lead presenter approved one by one. Then build the check for it (`review.md`, "A check for a rule of your own").
- **Spell names from a written record**, such as a team register or a directory, not from chat: one tester's surname arrived spelled one way in a message and another in the register. Use the record's spelling, tell the presenters you did, and flag the names you could not check.
- Never put people's email addresses, chats or private details on a slide or in a shared file.

## Someone else's material

When another presenter brings slides, figures or a deck:

- **Keep the numbers its owner presents**, and check every claim around them against the data. In one talk, the checks found a label contradicted by its own chart ("largest category"), a metric that counted thank-yous rather than success, a figure from an outdated test set, a wrong date, and a duration two months off.
- **Correct the wording on your slide, never their original**, and note why in `HANDOFF.md`.
- **Another presenter's deck is a source of images, not of text or format.** Take their pictures, recordings and clips (with their OK); write the words and build the slides in the talk's own style.

## Changes after approval

- **Map a requested change by its content, not its slide number.** The person may be looking at an older copy, or count a step that replaces the content as a slide of its own. State the mapping when you answer ("your slide 12, the pricing slide, is now slide 13"); when the number and the content disagree, go by their picture or ask.
- **Check each change against the outline:** the time, the presenters, the hand-overs.
- **Record each decision** in `OUTLINE.md` with its date and who made it, so it is not reopened.
