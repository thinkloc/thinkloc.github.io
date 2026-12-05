const actionTrace = [
  {
    name: "Proposal",
    purpose: "Mark the first candidate",
    think: "The distant bus looks partly out of frame.",
    token: "<box>(345,136),(458,260)</box>",
    box: [0.53988, 0.31203, 0.71666, 0.59477],
    iou: 0,
  },
  {
    name: "Delete",
    purpose: "Drop the wrong target",
    think:
      "The far-left bus is leaving the frame. The box selects the other bus.",
    token: "<delete>",
    box: null,
    iou: null,
  },
  {
    name: "Add",
    purpose: "Mark the bus on the left",
    think:
      "The large bus in the left foreground matches the query. Place a coarse box there.",
    token: "<add><box><|box_start|>(0,79),(187,270)<|box_end|></box></add>",
    box: [0.0006, 0.18204, 0.29297, 0.61757],
    iou: 0.824,
  },
  {
    name: "Move",
    purpose: "Lift the top, pull in the right edge",
    think:
      "The top edge cuts into the roof. Lift it and pull the right edge inward.",
    token: "<move><mv0><mv-6><mv-5><mv0></move>",
    box: [0.00061, 0.14026, 0.27887, 0.61757],
    iou: 0.943,
  },
  {
    name: "Move",
    purpose: "Trim the remaining background",
    think:
      "The top and right edges still include excess background. Make a smaller adjustment.",
    token: "<move><mv0><mv-4><mv-4><mv0></move>",
    box: [0.00087, 0.1288, 0.27251, 0.61757],
    iou: 0.986,
  },
  {
    name: "End",
    purpose: "Keep the final box",
    think: "The box covers the visible portion of the bus. Stop editing.",
    token: "<end>",
    box: [0.00087, 0.1288, 0.27251, 0.61757],
    iou: 0.986,
  },
];
