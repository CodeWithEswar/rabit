import {
  at,
  backpack,
  circle,
  dark,
  ellipse,
  group,
  head,
  helmet,
  laptop,
  mid,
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
} from "./geometry.mjs"

function loading() {
  return (
    shadow(131, 177, 73, 5) +
    path(
      "M30 122c14-10 25-13 44-16m-50 34c10-6 20-9 31-10m-15 24 23-5",
      "none",
      quiet,
      2.6,
    ) +
    group(
      "rotate(-7 130 115)",
      rabbit(151, 118, {
        pose: "leap",
        paw: "stretch",
        angle: "swept",
        tilt: -5,
        mood: "smile",
      }),
    ) +
    sparkle(194, 83, 5)
  )
}

function success(motion = false) {
  return (
    shadow(121, 181, 92) +
    rabbit(99, 112, {
      motion,
      size: 0.94,
      tilt: -5,
      pose: "stand",
      angle: "swept",
      paw: "hug",
      mood: "smile",
      over: at(
        60,
        30,
        circle(0, 0, 30, dark) +
          circle(0, 0, 24, paper) +
          path("m-11 0 8 8 15-17", "none", "#18181b", 4.5),
      ),
    }) +
    sprig(40, 176, 0.55) +
    sparkle(177, 81, 6) +
    sparkle(199, 112, 4, quiet)
  )
}

function failed() {
  return (
    shadow(120, 171, 96) +
    rabbit(103, 113, {
      pose: "crouch",
      angle: "upright",
      tilt: -22,
      paw: "chin",
      mood: "worried",
      size: 0.92,
    }) +
    warning(169, 144, 1.16) +
    sprig(39, 166, 0.49) +
    path("M169 107v-8m12 12 6-6", "none", quiet, 2)
  )
}

function comingSoon() {
  return (
    shadow(120, 166, 103, 12) +
    ellipse(120, 155, 91, 18, dark, quiet, 2.1) +
    ellipse(120, 157, 78, 12, "#18181b", "none") +
    at(
      118,
      145,
      group(
        "scale(.83)",
        head({ angle: "upright", tilt: 1, expression: "curious" }),
      ),
    ) +
    path(
      "M32 157c19 3 67 10 89 10s68-7 87-11c-10 8-51 18-88 18-45 0-82-8-88-17Z",
      mid,
      quiet,
      1.3,
    ) +
    ellipse(91, 164, 9, 5, paper) +
    ellipse(149, 163, 8, 5, paper) +
    sparkle(67, 91, 6) +
    sparkle(172, 79, 7) +
    sparkle(185, 112, 4, quiet)
  )
}

function underDevelopment() {
  return (
    shadow(120, 179, 93) +
    rabbit(145, 112, {
      size: 0.91,
      pose: "sit",
      flip: true,
      tilt: 10,
      paw: "typing",
      accessory: helmet(),
      angle: "upright",
    }) +
    laptop(95, 139, 0.87, true) +
    sprig(184, 174, 0.64) +
    sparkle(53, 86, 5) +
    sparkle(193, 99, 4, quiet)
  )
}

function login() {
  return (
    shadow(122, 181, 96) +
    rabbit(104, 114, {
      size: 0.94,
      pose: "stand",
      angle: "swept",
      tilt: -2,
      paw: "hold",
      over: at(
        60,
        33,
        group(
          "rotate(-31)",
          path("M-23-4H5v10h-8v7h-8V6h-12Z", mid) +
            circle(16, 1, 16, silver) +
            circle(17, 1, 5.8, paper),
        ),
      ),
    }) +
    sprig(37, 176, 0.64) +
    sparkle(190, 106, 6, quiet)
  )
}

function logout() {
  return (
    shadow(120, 186, 94) +
    rabbit(124, 116, {
      pose: "sit",
      angle: "upright",
      tilt: -22,
      paw: "wave",
      size: 0.99,
      mood: "smile",
      expression: "wink",
      behind: backpack(),
    }) +
    path("M73 104l-6-7m1 16-10-3", "none", quiet, 2) +
    sparkle(171, 90, 6) +
    sprig(181, 178, 0.61, true)
  )
}

function expired(motion = false) {
  return (
    shadow(122, 179, 92) +
    rabbit(96, 110, {
      motion,
      pose: "sit",
      tilt: -8,
      paw: "hug",
      size: 0.92,
      mood: "worried",
      over: at(
        61,
        37,
        circle(0, 0, 28, dark) +
          circle(0, 0, 23, paper) +
          path(
            "M0-17v3m0 28v3m-17-17h3m28 0h3M0-11V1l-7 7",
            "none",
            "#18181b",
            2.1,
          ) +
          circle(0, 1, 2.1, dark, "none"),
      ),
    }) +
    sprig(42, 174, 0.57) +
    path("M183 103l7-5m-6 12 9-1", "none", quiet, 2.1)
  )
}

function verification(motion = false) {
  return (
    shadow(118, 182, 90) +
    rabbit(121, 109, {
      motion,
      pose: "stand",
      angle: "drooped",
      tilt: -10,
      size: 0.95,
      flip: true,
      paw: null,
    }) +
    group(
      "rotate(-10 119 140)",
      at(
        119,
        142,
        rect(-41, -26, 82, 53, 7, silver) +
          path(
            "M-38-23 0 5l38-28M-38 22l25-22m51 22L12 1",
            "none",
            "#18181b",
            2.1,
          ) +
          circle(0, 5, 6, dark),
      ),
    ) +
    ellipse(83, 146, 8, 6, paper) +
    ellipse(153, 141, 8, 6, paper) +
    sprig(40, 176, 0.56) +
    sparkle(169, 97, 7) +
    sparkle(189, 114, 4, quiet)
  )
}

function crate(x, y, direction) {
  const arrow =
    direction === "up" ? "M0 12v-22m-8 8 8-8 8 8" : "M0-10v22m-8-8 8 8 8-8"
  return at(
    x,
    y,
    path("M-40-17l12-12h56l12 12Z", dark) +
      rect(-41, -18, 82, 53, 5, silver) +
      path("M-35-9V26m70-35v35", "none", mid, 2) +
      path(arrow, "none", "#18181b", 3.4),
  )
}

function upload() {
  return (
    shadow(124, 181, 93) +
    rabbit(91, 107, {
      pose: "stand",
      tilt: -15,
      paw: "reach",
      angle: "upright",
      size: 0.93,
      expression: "curious",
    }) +
    crate(150, 142, "up") +
    ellipse(119, 123, 8, 5.5, paper) +
    sprig(46, 176, 0.55) +
    sparkle(189, 99, 6)
  )
}

function download() {
  return (
    shadow(120, 180, 91) +
    rabbit(150, 104, {
      pose: "crouch",
      tilt: 20,
      paw: "point",
      flip: true,
      size: 0.94,
    }) +
    crate(99, 144, "down") +
    ellipse(127, 126, 8, 5.5, paper) +
    sprig(190, 175, 0.6, true) +
    sparkle(52, 97, 5, quiet)
  )
}

function celebrate() {
  return (
    shadow(120, 191, 65, 5) +
    rabbit(121, 122, {
      pose: "stand",
      angle: "upright",
      tilt: 12,
      paw: "celebrate",
      mood: "smile",
      expression: "wink",
    }) +
    sparkle(68, 64, 6) +
    sparkle(174, 69, 8) +
    sparkle(202, 139, 6, quiet) +
    path(
      "M41 106q9-7 17 0m139-6q7-4 12 4m-37 60 13 7m-134-23-8 6m111-102 2-9",
      "none",
      signal,
      2.65,
    ) +
    circle(57, 126, 3, quiet, "none") +
    circle(186, 125, 3.7, quiet, "none")
  )
}

function maintenance(motion = false) {
  return (
    shadow(121, 186, 101) +
    sprig(182, 180, 0.74, true) +
    rabbit(143, 116, {
      motion,
      pose: "crouch",
      flip: true,
      angle: "drooped",
      tilt: -14,
      paw: "grip",
      accessory: helmet(),
      over: at(26, 32, tool(6, 0, "screwdriver")),
    }) +
    laptop(91, 145, 0.82, true) +
    sparkle(45, 105, 5) +
    path("M163 87l8-7m-5 16 11-3", "none", quiet, 2)
  )
}

function noInternet() {
  return (
    ellipse(120, 120, 76, 70, silver, quiet, 2) +
    ellipse(120, 120, 65, 60, paper) +
    group(
      "translate(119 113) scale(1.42)",
      path(
        "M-26-9a38 38 0 0 1 52 0M-17 0a25 25 0 0 1 34 0M-8 9a12 12 0 0 1 15-1m8 1 11 11m0-11L15 20",
        "none",
        "#18181b",
        3.3,
      ) + circle(0, 17, 3, "#18181b", "none"),
    ) +
    path(
      "M108 153c-2-8-7-16-11-16-4 1-4 5 0 12l5 6m10-2c2-10 7-17 11-15 4 2 0 10-6 17",
      "none",
      quiet,
      2,
    ) +
    sparkle(179, 63, 6) +
    sparkle(55, 164, 4, quiet)
  )
}

export const stateArt = {
  loading,
  success,
  failed,
  "coming-soon": comingSoon,
  "under-development": underDevelopment,
  login,
  logout,
  "session-expired": expired,
  "email-verification": verification,
  upload,
  download,
  celebrate,
  maintenance,
  "no-internet": noInternet,
}
