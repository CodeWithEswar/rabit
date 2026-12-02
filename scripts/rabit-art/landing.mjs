import {
  at,
  backpack,
  books,
  circle,
  dark,
  ellipse,
  group,
  headphones,
  laptop,
  mark,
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
} from "./geometry.mjs"

function hero() {
  return (
    shadow(159, 194, 131, 9) +
    sprig(38, 188, 0.94) +
    sprig(278, 187, 0.77, true) +
    books(37, 138, 1.09) +
    rabbit(143, 113, {
      size: 1.12,
      tilt: 8,
      paw: "typing",
      accessory: headphones(),
    }) +
    laptop(193, 137, 1.17) +
    at(
      212,
      65,
      path(
        "M9 0h43q9 0 9 9v21q0 9-9 9H22L9 49l2-10H9q-9 0-9-9V9q0-9 9-9Z",
        dark,
      ),
      path("m22 12-8 7 8 6m17-13 8 7-8 6M34 10l-7 18", "none", paper, 2.65),
    ) +
    sparkle(59, 83, 7) +
    sparkle(284, 119, 5) +
    sparkle(82, 106, 4, quiet)
  )
}

function portal() {
  return (
    shadow(196, 196, 65, 7) +
    group(
      "rotate(13 217 119)",
      ellipse(217, 119, 36, 75, silver, quiet, 2.8) +
        ellipse(217, 119, 28, 65, dark) +
        path("M224 65c13 13 21 37 15 67m-3 12-4 10", "none", silver, 2.4),
    ) +
    path(
      "M37 129c19-13 36-18 59-20m-68 44c12-7 21-10 37-13m-15 29c10-5 22-8 31-8",
      "none",
      quiet,
      2.3,
    ) +
    rabbit(177, 114, {
      pose: "leap",
      size: 1.03,
      tilt: -9,
      paw: "stretch",
      mood: "smile",
    }) +
    sparkle(82, 69, 8) +
    sparkle(269, 104, 9) +
    sparkle(113, 191, 5) +
    sparkle(58, 91, 4, quiet)
  )
}

function readingBook(x, y) {
  return at(
    x,
    y,
    path(
      "M-64-19Q-41-26-10-4Q10-21 47-31L28 24Q2 30-10 32Q-36 17-59 18Z",
      dark,
    ),
    path(
      "M-60-25Q-37-29-10-9Q12-25 43-35L28 17Q7 22-10 27Q-37 12-56 14Z",
      paper,
    ),
    path(
      "M-10-9V27M-48-15q15 2 27 10m-25-2q12 2 24 9m24-7 28-11M1 2l24-9",
      "none",
      mid,
      1.85,
    ),
    path("M-63-18l-9 3 7 37q24 1 55 11l-50-13Z", silver),
  )
}

function documentation() {
  return (
    shadow(160, 192, 126, 7) +
    sprig(42, 188, 0.74) +
    sprig(277, 188, 0.61, true) +
    books(42, 140, 0.99) +
    rabbit(165, 120, {
      angle: "upright",
      pose: "sit",
      tilt: 11,
      paw: "read",
      size: 1.03,
    }) +
    readingBook(218, 161) +
    ellipse(169, 173, 8, 5, paper) +
    ellipse(245, 173, 7.5, 5.1, paper) +
    sparkle(86, 94, 5) +
    sparkle(238, 76, 5, quiet)
  )
}

function welcome() {
  return (
    shadow(162, 199, 87, 6) +
    sprig(83, 194, 0.82) +
    sprig(233, 195, 0.71, true) +
    rabbit(157, 120, {
      pose: "stand",
      angle: "upright",
      flip: true,
      tilt: 12,
      size: 1.1,
      mood: "smile",
      paw: "waveHigh",
      behind: backpack(),
      over: path("M-26 26q-13 11-9 27", "none", dark, 5),
    }) +
    path("M220 104l8-8m-2 19 13-3", "none", quiet, 2.15) +
    sparkle(78, 88, 7) +
    sparkle(249, 132, 5) +
    sparkle(106, 65, 4, quiet)
  )
}

function landscape() {
  const rearEars = group(
    "rotate(-17 88 161)",
    at(
      88,
      161,
      path(
        "M-9 4C-22-6-33-27-30-39C-28-47-20-47-15-40C-6-30-4-11-1 1Z",
        dark,
        paper,
        1.7,
      ),
      path(
        "M3 2C0-12 3-34 13-44C19-50 25-46 25-37C23-23 15-5 10 5Z",
        dark,
        paper,
        1.7,
      ),
    ),
  )

  return (
    circle(196, 90, 46, silver, quiet, 1.4) +
    circle(180, 82, 6, mid, "none") +
    circle(205, 112, 4, mid, "none") +
    path(
      "M7 177l43-37 24 13 43-49 21 18 19 17 27-22 30 30 35-41 64 71Z",
      silver,
      "none",
    ) +
    path(
      "M7 181l51-21 26 12 39-31 37 38 44-30 31 24 37-23 41 34v18H7Z",
      mid,
      "none",
    ) +
    path(
      "m9 190 43-8 38 8 39-12 39 18 37-21 55 13 48-12 5 20-5 15H9Z",
      dark,
      "none",
    ) +
    path(
      "M14 213c70-30 115-26 168-13s83 15 123 4c-10 14-45 17-86 16H27Z",
      "#18181b",
      quiet,
      1.3,
    ) +
    at(
      254,
      164,
      mark("M1-24-9-10h6l-8 11h7l-10 13H17L7 1h6L4-10h7Z", dark),
      mark("m23-9-9 12h5l-8 11h23L26 3h4Z", dark),
    ) +
    rearEars +
    path(
      "M78 165c0-12 13-17 23-14 12 4 20 17 17 26l-3 5c14 5 18 18 11 24-8 7-40 6-48 2-6-3-9-9-5-16 4-7 9-10 13-11-4-4-8-9-8-16Z",
      dark,
      paper,
      1.8,
    ) +
    ellipse(77, 201, 9, 7, dark, paper, 1.7) +
    sparkle(78, 83, 4) +
    sparkle(255, 70, 6) +
    sparkle(134, 63, 3) +
    sparkle(283, 106, 3, quiet) +
    circle(46, 110, 1.8, quiet, "none")
  )
}

export const landingArt = {
  "hero-rabit": hero,
  "get-started": portal,
  documentation,
  welcome,
  "brand-landscape": landscape,
}
