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
    when: "Week 1, Monday", purpose: "The first lesson in the new design: reading, the window figure, the flow and the day's check." }
];
