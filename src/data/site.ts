/**
 * ALL wording, categories and sample spending live in this file, including what the bot says.
 * The home baker and the spending are made up.
 */
export type Category = "stock" | "travel" | "food" | "bills" | "people" | "other";

export const site = {
  name: "Kahaan Gaya",
  title: "Kahaan Gaya: an expense bot you text like a friend",
  description: "Type “450 petrol” and it’s written down. A demo Telegram bot for small businesses that keeps track of where the money went.",
  url: "https://kahaan-gaya.vercel.app",
  skipLink: "Skip to the chat",
  newTab: "(opens in a new tab)",
  /** Personal previews for cold messages: ?for=Business+Name&city=City. See PreviewFor. */
  preview: {
    names: [],
    madeFor: "Preview made for {name}.",
    note: "The spending here is made up. Yours would record your own, straight from Telegram.",
    cta: "Make it mine",
    dismiss: "Close the preview bar",
    whatsapp: "919555895510",
    message: "Hi Priyanshu! I saw the expense bot preview you made for {name}. I’d like to talk about one like it.",
    newTab: "(opens in a new tab)",
  },
  /** The bot's Telegram name without the @. Leave empty until it's switched on. */
  telegram: "",

  hero: {
    heading: "Where did it go?",
    text: "That’s what kahaan gaya means, and it’s what everyone says about money at the end of the month. Text this bot what you spent, the way you’d tell a friend. It does the writing down.",
    demo: "Try it here. The spending belongs to a made-up home baker, and nothing you type leaves this page.",
  },

  chat: {
    label: "Chat with the bot",
    you: "You",
    bot: "Bot",
    inputLabel: "Message",
    placeholder: "450 petrol",
    send: "Send",
    tryLabel: "Messages to try",
    tries: ["450 petrol", "chai 20, samosa 30", "1.2k cake boxes yesterday", "how much on travel?", "month", "undo"],
    download: "Download it",
    fileName: "expenses.csv",
    live: "Use it in Telegram",
    notLive: "This page runs the same code as the Telegram bot. The bot isn’t open to the public yet.",
  },

  rack: {
    heading: "The ticket rack",
    text: "Bus conductors keep a pad of tickets for each fare. Here, each kind of spending gets one.",
    none: "Nothing yet",
    total: "{amount} this month",
    more: "and {n} more",
  },

  categories: {
    stock: { name: "Stock", words: "flour maida butter sugar eggs cream chocolate boxes box packaging ribbon stock material supplies wholesale ingredients atta cloth fabric thread tiles cement paint tools" },
    travel: { name: "Travel", words: "petrol diesel fuel auto rickshaw cab taxi uber ola bus train metro parking toll delivery courier porter cng bike flight" },
    food: { name: "Food", words: "chai tea coffee samosa lunch dinner breakfast snacks khana biryani water juice restaurant swiggy zomato vada pav thali doodh milk sabzi vegetables" },
    bills: { name: "Bills", words: "rent electricity bijli light gas cylinder wifi internet phone recharge mobile insurance emi loan bill subscription tax gst repair" },
    people: { name: "People", words: "salary wages helper staff maid driver advance ramu tip labour labor worker bonus" },
    other: { name: "Other", words: "" },
  } as Record<Category, { name: string; words: string }>,

  /** What the bot says. Plain text only, because the same words go to Telegram. */
  bot: {
    hello: "Hello! Tell me what you spent, like “450 petrol” or “chai 20, samosa 30”. Ask “how much this week?” whenever you like.",
    added: "Got it: {label}, {amount} ({category}).",
    addedOn: "Got it: {label}, {amount} ({category}), on {day}.",
    addedMany: "Got {n} things, {amount} in all:",
    addedLine: "{label}, {amount} ({category})",
    soFar: "Today so far: {amount}.",
    total: "{when}: {amount}.",
    totalFor: "{what}, {when}: {amount}.",
    nothing: "{when}: nothing yet.",
    nothingFor: "{what}, {when}: nothing yet.",
    line: "{name}: {amount}",
    biggest: "The biggest was {label}, {amount}.",
    undone: "Took out {label}, {amount}.",
    nothingToUndo: "There’s nothing to take out.",
    noAmount: "How much was it? Send it again with the amount, like “{example} 200”.",
    tooBig: "That’s over ₹1 crore. If it’s real, congratulations, but I’m leaving it out.",
    help:
      "Just type what you spent:\n450 petrol\nchai 20, samosa 30\n1.2k boxes yesterday\n\nYou can also send:\ntoday, week or month\nhow much on petrol?\nundo, to take out the last one\nexport, for a spreadsheet\n\nAdd #stock or #travel to choose the kind yourself.",
    unclear: "I didn’t get that. Type what you spent, like “450 petrol”, or send “help”.",
    exported: "Here’s the list so far, ready for Excel.",
    when: { today: "Today", yesterday: "Yesterday", week: "This week", month: "This month" },
    label: "Something",
    csv: ["Date", "What", "Kind", "Amount"],
    squashed: "{n} older things",
    pinned: "Kahaan Gaya, {month}",
    pinnedHelp: "I keep your list in this pinned message. Please don’t unpin it.",
    failed: "Something went wrong on my side and that wasn’t saved. Please send it again.",
  },

  how: {
    heading: "Why a chat and not an app",
    points: [
      { title: "It’s already open", text: "Nobody opens an accounts app in a moving auto. Everybody can send a three-word message." },
      { title: "It takes it as you say it", text: "Commas, “1.2k”, “yesterday”, “kal”, the amount first or last. It sorts each one into the right kind." },
      { title: "Your list stays in your chat", text: "The Telegram bot keeps the month in a pinned message in your own chat. There’s no account and no other copy." },
      { title: "Other jobs it could do", text: "Daily sales from each branch, staff attendance, stock counts, orders. If it’s a short message today, it can be a bot." },
    ],
  },

  footer: {
    text: "Kahaan Gaya is a demo by HeadScratch. It isn’t connected to Telegram the company.",
    link: "Want a bot for your business?",
    href: "https://headscratch.in/#contact",
  },

  /** Days ago, what was typed */
  sample: [
    [9, "rent 6500"],
    [8, "flour 25kg 980"],
    [8, "auto 90"],
    [7, "butter 1690"],
    [6, "helper 800"],
    [5, "cylinder 910"],
    [5, "delivery 240"],
    [4, "cake boxes 620"],
    [4, "chai 40"],
    [3, "chocolate 1260"],
    [2, "delivery 310"],
    [2, "lunch 180"],
    [1, "helper 800"],
    [1, "cream 490"],
    [1, "parking 40"],
  ] as [number, string][],
};
