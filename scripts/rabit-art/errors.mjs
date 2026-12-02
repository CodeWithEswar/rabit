import {
  at,
  backpack,
  circle,
  dark,
  group,
  helmet,
  mid,
  motionPart,
  padlock,
  paper,
  path,
  quiet,
  rabbit,
  rect,
  shadow,
  signal,
  silver,
  sparkle,
  sprig,
  tool,
  warning,
  wifi,
} from "./geometry.mjs"

function badRequest(motion = false) {
  return (
    shadow(119, 183, 93) +
    sprig(35, 178, 0.65) +
    rabbit(85, 110, {
      motion,
      pose: "crouch",
      paw: "point",
      angle: "upright",
      tilt: 9,
      expression: "curious",
      mood: "worried",
    }) +
    group(
      "rotate(9 158 129)",
      at(
        137,
        85,
        path("M7 0h31l18 18v58q0 6-6 6H7q-7 0-7-7V7q0-7 7-7Z", paper),
        path("M38 0v17h18M11 30h31M11 39h16M11 48h11", "none", quiet, 2),
        circle(44, 62, 15, dark) +
          path("m38 56 12 12m0-12-12 12", "none", paper, 2.6),
      ),
    ) +
    sparkle(200, 90, 5, quiet)
  )
}

function signIn(motion = false) {
  return (
    shadow(125, 184, 92) +
    at(
      150,
      90,
      path("M0 91V29C0 12 11 0 28 0c16 0 29 13 29 29v62", silver),
      path("M7 90V29a21 21 0 0 1 42 0v61", mid),
      path("M12 37h32M12 64h32M18 36v53m10-52v52m10-52v52", "none", dark, 2.4),
      padlock(29, 45, 0.86),
    ) +
    rabbit(91, 119, {
      motion,
      size: 0.9,
      pose: "stand",
      tilt: -13,
      paw: "chin",
      behind: backpack(),
      expression: "curious",
    }) +
    sprig(41, 179, 0.63) +
    sparkle(118, 76, 5)
  )
}

function accessDenied(motion = false) {
  return (
    shadow(123, 183, 101) +
    sprig(204, 178, 0.64, true) +
    at(
      127,
      63,
      path("M0 116V34C0 13 13 0 34 0c20 0 34 14 34 34v82Z", silver),
      path("M7 115V34C7 16 17 8 34 8c16 0 26 10 26 26v81Z", dark),
      path("M16 105V37c0-15 7-21 18-21", "none", mid, 1.6),
      padlock(34, 55, 1.15),
      circle(51, 75, 3, silver),
    ) +
    rabbit(83, 116, {
      motion,
      pose: "stand",
      angle: "upright",
      paw: "folded",
      tilt: -6,
      mood: "worried",
      size: 0.92,
    }) +
    sprig(35, 178, 0.54)
  )
}

function notFound(motion = false) {
  return (
    shadow(124, 184, 97) +
    at(
      151,
      81,
      rect(21, 4, 8, 95, 3, silver),
      motionPart(
        motion,
        "sign",
        path("M7 21h46l12 13-12 12H7Z", paper) +
          path("M-1 57l13-11h37v21H12Z", silver) +
          path("M16 31h28m-22 24h17", "none", quiet, 1.8),
      ),
    ) +
    rabbit(92, 113, {
      motion,
      pose: "sit",
      paw: "chin",
      behind: backpack(),
      expression: "curious",
      mood: "worried",
      tilt: -13,
      size: 0.94,
      over: motion
        ? at(
            0,
            39,
            motionPart(
              true,
              "map",
              path("M-6 1l13 4 13-5 14 4-6 21-13-3-13 4-13-5Z", paper) +
                path(
                  "M7 5 2 26M20 0l-5 22m-23-8 11 5 12-6 12 3",
                  "none",
                  quiet,
                  1.4,
                ),
            ),
          )
        : "",
    }) +
    motionPart(
      motion,
      "question",
      path(
        "M118 59c0-6 6-10 12-9 10 1 13 11 7 17-4 4-8 4-8 10",
        "none",
        signal,
        3,
      ) + circle(129, 85, 2.2, signal, "none"),
    ) +
    sprig(38, 178, 0.62) +
    sprig(202, 178, 0.47, true)
  )
}

function tooMany(motion = false) {
  return (
    shadow(121, 172, 94) +
    at(
      43,
      104,
      path(
        "M-16 4v11c0 11 7 18 15 20-9 3-15 11-15 20v6h32v-6c0-9-6-17-15-20 8-2 15-9 15-20V4Z",
        paper,
      ),
      path(
        "M-11 16h22c0 8-5 13-11 17-6-4-11-9-11-17Zm0 42c2-7 7-12 11-12s9 5 11 12Z",
        mid,
        "none",
      ),
      path("M0 35v8", "none", quiet, 1.3) +
        rect(-21, 0, 42, 6, 3, dark) +
        rect(-21, 59, 42, 6, 3, dark),
    ) +
    rabbit(108, 123, {
      motion,
      pose: "rest",
      angle: "drooped",
      tilt: -12,
      expression: "closed",
      mood: "sleep",
      paw: "sleep",
      flip: true,
      size: 0.92,
    }) +
    path(
      "M172 69c-1 9 6 15 14 13-3 6-11 8-17 3-6-5-4-12 3-16Z",
      silver,
      quiet,
      1.5,
    ) +
    sparkle(155, 77, 3.5, quiet) +
    sprig(205, 165, 0.52, true)
  )
}

function serverError(motion = false) {
  return (
    shadow(121, 185, 96) +
    sprig(36, 178, 0.58) +
    at(
      143,
      105,
      rect(3, 0, 55, 76, 5, dark) +
        [5, 28, 51]
          .map((y, i) =>
            at(
              0,
              y,
              rect(0, 0, 60, 20, 4, i === 1 ? mid : dark) +
                path("M8 10h16", "none", silver, 1.6) +
                motionPart(
                  motion,
                  "signal",
                  circle(42, 10, 2.3, paper, "none"),
                ) +
                circle(50, 10, 2.3, i === 1 ? dark : silver, "none"),
            ),
          )
          .join(""),
    ) +
    warning(169, 76, 0.68) +
    rabbit(85, 119, {
      motion,
      size: 0.89,
      pose: "sit",
      paw: "grip",
      mood: "worried",
      tilt: -7,
      over: at(24, 32, tool(4, 0)),
    }) +
    path("m206 94 9-5m-5 13 10 2", "none", signal, 2.1)
  )
}

function unavailable(motion = false) {
  return (
    shadow(123, 182, 96) +
    at(
      142,
      120,
      path("M5 57l13-33m41 33L47 24", "none", signal, 4) +
        rect(0, 0, 67, 26, 3, silver) +
        path(
          "M3 22 22 3h10L11 23Zm24 1L47 3h10L36 23Zm25 0L65 10v10l-3 3Z",
          dark,
          "none",
        ),
    ) +
    at(
      40,
      147,
      path("M-12 29-2 0q2-4 5 0l10 29Z", silver),
      path("M-7 17H8", "none", dark, 4) + rect(-16, 28, 33, 5, 2.5, mid),
    ) +
    rabbit(92, 112, {
      motion,
      accessory: helmet(),
      pose: "stand",
      tilt: 7,
      paw: "folded",
      angle: "drooped",
    }) +
    sparkle(165, 85, 5) +
    sparkle(194, 64, 6, quiet)
  )
}

function offline(motion = false) {
  return (
    shadow(123, 180, 94) +
    sprig(38, 174, 0.58) +
    motionPart(motion, "signal", wifi(173, 87, { off: true, size: 1.25 })) +
    path("M169 164c18 0 18 15 36 15h15", "none", signal, 3) +
    rect(152, 155, 18, 17, 4, dark) +
    path("M152 161h-7m7 6h-7", "none", signal, 2.4) +
    rabbit(96, 120, {
      motion,
      size: 0.92,
      pose: "crouch",
      tilt: 7,
      expression: "closed",
      paw: "hold",
      mood: "worried",
      over: at(
        29,
        43,
        rect(-4, -5, 15, 11, 2, silver),
        path("M11-2h5m-5 5h5", "none", signal, 2),
      ),
    })
  )
}

export const errorArt = {
  400: badRequest,
  401: signIn,
  403: accessDenied,
  404: notFound,
  429: tooMany,
  500: serverError,
  503: unavailable,
  offline,
}
