/* Every page of the FDE program site, in one list.
   The top bar, the resources index and the search palette all read this.
   group: "Curriculum" | "Weekly work" | "Delivery" | "Practice" | "Reference"
   need:  "required" | "optional" | "" (only where the real page says so)
   when:  short timing note, plain words, or "" */
// Staged rollout: a page is listed here in the same pull request that adds it.
window.PAGES = [
  { file: "index.html", group: "Reference", title: "New site shell", need: "",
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
    when: "Week 1, Friday", purpose: "Build the one client every model call goes through, review it by layer, and start a prompt library." }
];
