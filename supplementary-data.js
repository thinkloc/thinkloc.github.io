const supplementaryTraces = {
  13: [
    {
      iou: 0.646,
      box: [0.00092, 0.27829, 0.39712, 0.87342],
      think: "The skier in red is on the left, carrying skis.",
      token: "<box>(0,233),(333,733)</box>",
      verb: "box",
    },
    {
      iou: 0.927,
      box: [0.00097, 0.3355, 0.43515, 0.98766],
      think:
        "Adjust the top and bottom to include his headband and the arm holding the rope.",
      token: "<move><mv0><mv6><mv6><mv7></move>",
      verb: "move",
    },
    {
      iou: 0.992,
      box: [0.00097, 0.3511, 0.4456, 1.00057],
      think: "Extend the right edge to include the orange jacket.",
      token: "<move><mv0><mv4><mv4><mv6></move>",
      verb: "move",
    },
    {
      iou: 0.992,
      box: [0.00097, 0.3511, 0.4456, 1.00057],
      think: "The box now contains the skier and his gear.",
      token: "<end>",
      verb: "end",
    },
  ],
  12: [
    {
      think:
        "The initial proposal selects the woman reaching out in the red sweater.",
      iou: 0.039,
      token: "<box>(273,145),(480,376)</box>",
      box: [0.42428, 0.30045, 0.75298, 0.78758],
      verb: "box",
    },
    {
      think:
        "The query asks for the woman watching. Remove the box on the player.",
      iou: null,
      token: "<delete>",
      box: null,
      verb: "delete",
    },
    {
      think: "Place a box on the woman in blue near the doorway.",
      iou: 0.912,
      token:
        "<add><box><|box_start|>(469,189),(590,376)<|box_end|></box></add>",
      box: [0.73097, 0.39213, 0.92535, 0.78748],
      verb: "add",
    },
    {
      think: "Raise the top edge and widen the box to fit the observer.",
      iou: 0.987,
      token: "<move><mv-4><mv-5><mv4><mv0></move>",
      box: [0.72659, 0.37378, 0.9291, 0.78748],
      verb: "move",
    },
    {
      think: "The box encloses the upper body of the observer in blue.",
      iou: 0.987,
      token: "<end>",
      box: [0.72659, 0.37378, 0.9291, 0.78748],
      verb: "end",
    },
  ],
};
