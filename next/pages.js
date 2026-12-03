/* Every page of the FDE program site, in one list.
   The top bar, the resources index and the search palette all read this.
   group: "Curriculum" | "Weekly work" | "Delivery" | "Practice" | "Reference"
   need:  "required" | "optional" | "" (only where the real page says so)
   when:  short timing note, plain words, or "" */
// Staged rollout: a page is listed here in the same pull request that adds it.
window.PAGES = [
  { file: "index.html", group: "Curriculum", title: "Curriculum", need: "",
    when: "", purpose: "The ten weeks: where you are, what is open now and what comes next." },
  { file: "client-delivery.html", group: "Delivery", title: "Client delivery", need: "",
    when: "Each week", purpose: "The client's weekly ask and artifacts: find the problem under the ask, then ship one small increment." },
  { file: "shell.html", group: "Reference", title: "New site shell", need: "",
    when: "", purpose: "The shared tokens, controls, search and Ask for the redesigned pages." },
  { file: "w01d1.html", group: "Curriculum", title: "Week 1, Day 1: How an LLM actually spends its attention", need: "required",
    when: "Week 1, Monday", purpose: "The first lesson in the new design: reading, the window figure, the flow and the day's check." },
  { file: "w01d2.html", group: "Curriculum", title: "Week 1, Day 2: Model selection & API patterns", need: "required",
    when: "Week 1, Tuesday", purpose: "Pick a model with a six-axis scorecard, then call it reliably on your cloud." },
  { file: "w01d3.html", group: "Curriculum", title: "Week 1, Day 3: Prompt engineering & requirements synthesis", need: "required",
    when: "Week 1, Wednesday", purpose: "Design a prompt as an interface, then turn a vague client ask into a testable spec." },
  { file: "w01d4.html", group: "Curriculum", title: "Week 1, Day 4: Token optimization & output guardrails", need: "required",
    when: "Week 1, Thursday", purpose: "Spend fewer tokens, and never ship a model response unchecked." },
  { file: "w01d5.html", group: "Curriculum", title: "Week 1, Day 5: Build the LLM API client", need: "required",
    when: "Week 1, Friday", purpose: "Build the one client every model call goes through, review it by layer, and start a prompt library." },
  { file: "w02d1.html", group: "Curriculum", title: "Week 2, Day 1: RAG fundamentals & chunking", need: "required",
    when: "Week 2, Monday", purpose: "Decide where knowledge lives, then chunk a corpus so retrieval can find it." },
  { file: "w02d2.html", group: "Curriculum", title: "Week 2, Day 2: Embeddings & vector stores", need: "required",
    when: "Week 2, Tuesday", purpose: "Pick the embedding model, vector size, metric and store, and the limits each one sets." },
  { file: "w02d3.html", group: "Curriculum", title: "Week 2, Day 3: Retrieval strategies", need: "required",
    when: "Week 2, Wednesday", purpose: "Fuse dense and keyword search safely, then re-rank for precision." },
  { file: "w02d4.html", group: "Curriculum", title: "Week 2, Day 4: RAG evaluation", need: "required",
    when: "Week 2, Thursday", purpose: "Score retrieval and generation separately, and name the failure point." },
  { file: "w02d5.html", group: "Curriculum", title: "Week 2, Day 5: The RAG eval harness, end to end", need: "required",
    when: "Week 2, Friday", purpose: "Wire the pipeline end to end and prove a change helped with a harness run." },
  { file: "delivery-track.html", group: "Delivery", title: "Delivery track", need: "required",
    when: "Every week", purpose: "The delivery skills, week by week: steering meetings, blockers, estimates and the weekly loop." },
  { file: "alt-research-example.html", group: "Delivery", title: "Alternative research, worked example", need: "",
    when: "", purpose: "A full worked example of an alternative-research brief: the shape and depth expected before you write your own." },
  { file: "system-design.html", group: "Interview prep", title: "System design challenge", need: "required",
    when: "Weekly, released Tuesday", purpose: "One system-design challenge a week, tied to the curriculum, defended in the AI interview." },
  { file: "estimating-delivery.html", group: "Delivery", title: "Estimating delivery", need: "",
    when: "", purpose: "Size a whole feature with Claude, turn it into a date you hand a client, and carry the right buffer." },
  { file: "alt-research.html", group: "Delivery", title: "Alternative research", need: "required",
    when: "Every Wednesday, presented Friday", purpose: "Research the alternatives in the week's content space and defend a recommendation against real constraints." },
  { file: "certifications.html", group: "Delivery", title: "Cloud paths and certifications", need: "",
    when: "", purpose: "Pick one cloud and follow it: how the paths work, the lessons with cloud blocks, and the certifications." },
  { file: "atlas.html", group: "Think and reflect", title: "FDE mindset atlas", need: "",
    when: "", purpose: "A map of the FDE mindset: open a branch, then read a node's notes and their sources." }
];
