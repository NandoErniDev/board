import {
  buildPreview,
  type Preview,
  type SceneDefinition,
  type SceneEdge,
  type SceneNode,
} from "./scene";

export type TemplateDefinition = {
  id: string;
  name: string;
  category: string;
  description: string;
  scene: SceneDefinition;
  preview: Preview;
};

const rect = (
  id: string,
  x: number,
  y: number,
  label: string,
  extra: Partial<SceneNode> = {},
): SceneNode => ({
  id,
  kind: "rectangle",
  x,
  y,
  w: 180,
  h: 56,
  label,
  ...extra,
});

const ellipse = (
  id: string,
  x: number,
  y: number,
  label: string,
  extra: Partial<SceneNode> = {},
): SceneNode => ({
  id,
  kind: "ellipse",
  x,
  y,
  w: 170,
  h: 60,
  label,
  ...extra,
});

const diamond = (
  id: string,
  x: number,
  y: number,
  label: string,
  extra: Partial<SceneNode> = {},
): SceneNode => ({
  id,
  kind: "diamond",
  x,
  y,
  w: 200,
  h: 96,
  label,
  fontSize: 14,
  ...extra,
});

const arrow = (from: string, to: string, extra: Partial<SceneEdge> = {}): SceneEdge => ({
  from,
  to,
  ...extra,
});

const classBox = (
  id: string,
  x: number,
  y: number,
  label: string,
  extra: Partial<SceneNode> = {},
): SceneNode =>
  rect(id, x, y, label, {
    w: 210,
    h: 112,
    fontSize: 13,
    ...extra,
  });

const releasePipeline: SceneDefinition = {
  nodes: [
    rect("idea", 140, 40, "Idea"),
    rect("spec", 140, 132, "Spec", { tone: "info" }),
    diamond("review", 120, 224, "Approved?"),
    rect("build", 140, 364, "Build"),
    rect("ship", 140, 456, "Ship it", { tone: "success" }),
    rect("revise", 444, 238, "Revise", { w: 160, tone: "warn" }),
  ],
  edges: [
    arrow("idea", "spec"),
    arrow("spec", "review"),
    arrow("review", "build", { label: "yes" }),
    arrow("review", "revise", { label: "no" }),
    arrow("revise", "spec", { dashed: true }),
    arrow("build", "ship"),
  ],
};

const serviceArchitecture: SceneDefinition = {
  nodes: [
    rect("web", 40, 64, "Web client", { w: 170 }),
    rect("mobile", 40, 168, "Mobile client", { w: 170 }),
    rect("gateway", 300, 116, "API gateway", { w: 190, tone: "accent" }),
    rect("auth", 292, 252, "Auth", { w: 150, h: 52 }),
    rect("orders", 472, 252, "Orders", { w: 150, h: 52, tone: "accent" }),
    rect("billing", 652, 252, "Billing", { w: 150, h: 52 }),
    rect("postgres", 452, 384, "Postgres", { w: 180, tone: "info" }),
    rect("queue", 680, 384, "Event queue", { w: 160, tone: "info" }),
  ],
  edges: [
    arrow("web", "gateway"),
    arrow("mobile", "gateway"),
    arrow("gateway", "auth"),
    arrow("gateway", "orders"),
    arrow("gateway", "billing"),
    arrow("orders", "postgres"),
    arrow("orders", "queue"),
    arrow("billing", "queue"),
  ],
};

const homeNetwork: SceneDefinition = {
  nodes: [
    ellipse("internet", 300, 24, "Internet", { tone: "info" }),
    rect("firewall", 300, 128, "Firewall", { w: 170, h: 52, tone: "warn" }),
    rect("core", 300, 220, "Core switch", { w: 170, h: 52 }),
    rect("ap", 112, 320, "Wi-Fi AP", { w: 150, h: 52, tone: "accent" }),
    rect("nas", 310, 320, "NAS", { w: 140, h: 52 }),
    rect("workstation", 480, 320, "Workstation", { w: 160, h: 52 }),
    ellipse("laptop", 88, 420, "Laptop", { w: 140, h: 54 }),
    ellipse("phone", 252, 420, "Phone", { w: 130, h: 54 }),
  ],
  edges: [
    arrow("internet", "firewall"),
    arrow("firewall", "core"),
    arrow("core", "ap"),
    arrow("core", "nas"),
    arrow("core", "workstation"),
    arrow("ap", "laptop", { dashed: true }),
    arrow("ap", "phone", { dashed: true }),
  ],
};

const orderDomain: SceneDefinition = {
  nodes: [
    classBox("base", 330, 24, "BaseEntity\n—\nid: UUID\ncreatedAt: Date", { h: 100 }),
    classBox("order", 330, 196, "Order\n—\nstatus: Status\ntotal: Money", {
      w: 220,
      tone: "accent",
    }),
    classBox("customer", 56, 196, "Customer\n—\nemail: string\nname: string", { w: 200 }),
    classBox("item", 620, 196, "OrderItem\n—\nquantity: int\nunitPrice: Money", { w: 220 }),
    classBox("product", 620, 392, "Product\n—\nsku: string\nprice: Money", {
      w: 220,
      h: 100,
      tone: "info",
    }),
  ],
  edges: [
    arrow("order", "base", { arrowhead: "triangle" }),
    arrow("customer", "base", { arrowhead: "triangle" }),
    arrow("order", "customer", { label: "1 : n" }),
    arrow("order", "item", { label: "1 : n" }),
    arrow("item", "product", { label: "n : 1" }),
  ],
};

const blogSchema: SceneDefinition = {
  nodes: [
    classBox("users", 36, 56, "users\n—\nid  PK\nemail  UQ\ncreated_at", {
      w: 200,
      h: 118,
      tone: "accent",
    }),
    classBox("posts", 336, 56, "posts\n—\nid  PK\nauthor_id  FK\ntitle\npublished_at", {
      w: 220,
      h: 136,
      tone: "accent",
    }),
    classBox("comments", 336, 286, "comments\n—\nid  PK\npost_id  FK\nbody", { w: 220 }),
    classBox("tags", 660, 56, "tags\n—\nid  PK\nlabel  UQ", {
      w: 180,
      h: 96,
      tone: "info",
    }),
    classBox("post_tags", 660, 286, "post_tags\n—\npost_id  FK\ntag_id  FK", {
      w: 180,
      h: 104,
    }),
  ],
  edges: [
    arrow("users", "posts", { label: "1 : n" }),
    arrow("posts", "comments", { label: "1 : n" }),
    arrow("posts", "post_tags", { label: "1 : n" }),
    arrow("tags", "post_tags", { label: "1 : n" }),
  ],
};

const productBrainstorm: SceneDefinition = {
  nodes: [
    ellipse("center", 320, 214, "Thesis", { w: 190, h: 96, tone: "accent" }),
    ellipse("users", 36, 72, "Users", { w: 150, h: 56, tone: "info" }),
    ellipse("problems", 36, 330, "Problems", { w: 160, h: 56, tone: "warn" }),
    ellipse("ideas", 640, 72, "Ideas", { w: 150, h: 56, tone: "success" }),
    ellipse("risks", 640, 330, "Risks", { w: 150, h: 56, tone: "warn" }),
    rect("segments", 226, 18, "Segments", { w: 150, h: 46, fontSize: 13 }),
    rect("pains", 236, 402, "Pain points", { w: 160, h: 46, fontSize: 13 }),
    rect("experiments", 556, 18, "Experiments", { w: 160, h: 46, fontSize: 13 }),
    rect("constraints", 566, 402, "Constraints", { w: 160, h: 46, fontSize: 13 }),
  ],
  edges: [
    arrow("center", "users"),
    arrow("center", "problems"),
    arrow("center", "ideas"),
    arrow("center", "risks"),
    arrow("users", "segments"),
    arrow("problems", "pains"),
    arrow("ideas", "experiments"),
    arrow("risks", "constraints"),
  ],
};

function defineTemplate(
  input: Omit<TemplateDefinition, "preview">,
): TemplateDefinition {
  return { ...input, preview: buildPreview(input.scene) };
}

export const TEMPLATES: TemplateDefinition[] = [
  defineTemplate({
    id: "release-pipeline",
    name: "Release pipeline",
    category: "Flowchart",
    description: "Idea to shipped release, with a review loop.",
    scene: releasePipeline,
  }),
  defineTemplate({
    id: "service-architecture",
    name: "Service architecture",
    category: "Software architecture",
    description: "Clients, gateway, services and data stores.",
    scene: serviceArchitecture,
  }),
  defineTemplate({
    id: "home-network",
    name: "Home network",
    category: "Network diagram",
    description: "Internet, firewall, switch and devices.",
    scene: homeNetwork,
  }),
  defineTemplate({
    id: "order-domain",
    name: "Order domain",
    category: "UML class diagram",
    description: "Classes, attributes and inheritance.",
    scene: orderDomain,
  }),
  defineTemplate({
    id: "blog-schema",
    name: "Blog schema",
    category: "Database relationships",
    description: "Tables, keys and relationship cardinality.",
    scene: blogSchema,
  }),
  defineTemplate({
    id: "product-brainstorm",
    name: "Product brainstorm",
    category: "Brainstorm",
    description: "A thesis with users, problems, ideas and risks.",
    scene: productBrainstorm,
  }),
];

export function findTemplate(id: string): TemplateDefinition | undefined {
  return TEMPLATES.find((template) => template.id === id);
}
