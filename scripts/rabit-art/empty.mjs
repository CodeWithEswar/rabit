import {
  at,
  circle,
  dark,
  ellipse,
  group,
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
  speech,
  sprig,
} from "./geometry.mjs"

function search() {
  return (
    shadow(121, 183, 95) +
    sprig(38, 178, 0.56) +
    sparkle(56, 74, 5) +
    rabbit(101, 117, {
      pose: "sit",
      size: 0.94,
      angle: "upright",
      tilt: -12,
      paw: "grip",
      expression: "curious",
      over: at(
        61,
        30,
        path("M14 16l21 22q4 5-1 9-4 3-8-1L6 23Z", dark),
        circle(0, 0, 25, dark) +
          circle(0, 0, 19, silver) +
          path("M-13 1q0-10 10-13", "none", paper, 2.6),
      ),
    }) +
    sparkle(196, 95, 7, quiet)
  )
}

function bookmarks() {
  return (
    shadow(122, 183, 92) +
    rabbit(144, 117, {
      flip: true,
      pose: "sit",
      angle: "upright",
      tilt: 20,
      size: 0.92,
      paw: "hug",
      mood: "smile",
      over: at(
        56,
        40,
        path("M-22-14q0-5 5-5h34q5 0 5 5v46L0 19-22 32Z", dark),
        sparkle(0, 3, 10, paper),
      ),
    }) +
    sprig(43, 177, 0.62) +
    sprig(195, 178, 0.58, true) +
    sparkle(64, 94, 7)
  )
}

function discussions() {
  return (
    shadow(119, 178, 94) +
    sprig(36, 172, 0.55) +
    sprig(199, 172, 0.72, true) +
    speech(128, 66, 72) +
    rabbit(95, 129, {
      pose: "rest",
      angle: "upright",
      tilt: -10,
      size: 0.88,
      paw: "sleep",
      expression: "curious",
    }) +
    sparkle(120, 53, 4, quiet)
  )
}

function notifications() {
  return (
    shadow(121, 178, 94) +
    at(
      179,
      127,
      circle(0, 37, 8, mid) +
        path(
          "M-25 30c5-7 7-12 7-22a18 18 0 0 1 36 0c0 10 2 15 7 22 1 3-1 5-5 5h-40c-4 0-6-2-5-5Z",
          paper,
        ) +
        path("M0-10v-5m14 23c0 7 1 13 4 19", "none", quiet, 2),
    ) +
    rabbit(87, 121, {
      pose: "rest",
      angle: "upright",
      tilt: 23,
      expression: "closed",
      mood: "sleep",
      size: 0.99,
      flip: true,
      paw: "sleep",
    }) +
    sprig(36, 169, 0.46) +
    path("M179 88v-8m12 13 6-6", "none", quiet, 1.8)
  )
}

function notes() {
  return (
    shadow(123, 184, 93) +
    sprig(44, 178, 0.64) +
    sprig(186, 177, 0.5, true) +
    rabbit(100, 116, {
      pose: "stand",
      angle: "upright",
      tilt: 3,
      size: 0.92,
      paw: null,
    }) +
    at(
      89,
      138,
      rect(0, 0, 72, 40, 6, silver) +
        rect(4, 2, 63, 34, 4, paper) +
        path("M10 1v33m8-24h31m-31 9h38m-38 9h25", "none", mid, 1.75),
    ) +
    group(
      "rotate(29 157 115)",
      at(
        157,
        83,
        path("M-6 0q0-4 4-4h4q4 0 4 4v57l-6 12-6-12Z", mid),
        path("M-6 9H6m-12 47H6L0 69Z", paper),
        path("M0 13v38", "none", quiet, 1.6),
      ),
    ) +
    ellipse(143, 139, 9, 6, paper) +
    ellipse(93, 144, 7, 4.6, paper)
  )
}

function progress() {
  return (
    shadow(120, 186, 91) +
    path(
      "M93 184c13-22 44-29 58-43 13-12 3-19-13-23-19-5-18-17-5-25 11-7 24-10 29-21h11c-5 11-11 17-22 24-9 6-7 9 8 13 27 7 40 17 39 32-1 16-26 29-29 43Z",
      mid,
      "none",
    ) +
    path(
      "M109 184c12-15 33-24 46-34 23-19 10-29-10-35-21-6-22-16-3-25",
      "none",
      dark,
      1.75,
    ) +
    path("M164 73V49l23 7-23 7", paper, signal, 2.2) +
    rabbit(72, 145, {
      pose: "crouch",
      size: 0.64,
      angle: "swept",
      tilt: -7,
      paw: "reach",
      expression: "curious",
    }) +
    sparkle(139, 66, 5) +
    sprig(44, 181, 0.38) +
    sprig(210, 180, 0.47, true)
  )
}

function achievements() {
  return (
    shadow(124, 181, 95) +
    at(
      158,
      101,
      path(
        "M-20-15h-13c-3 14 3 24 16 26m37-26h13c3 14-3 24-16 26",
        "none",
        quiet,
        3.6,
      ) +
        path("M-19-21v20c0 15 8 25 19 25s19-10 19-25v-20Z", silver) +
        path("M-22-23h44v7h-44Z", paper) +
        path("M0 25v22m-11 0h22", "none", signal, 3) +
        rect(-20, 47, 40, 11, 3, mid) +
        rect(-27, 58, 54, 17, 4, dark) +
        path("M-5 64H5", "none", silver, 2),
    ) +
    rabbit(88, 123, {
      pose: "stand",
      angle: "drooped",
      tilt: -24,
      size: 0.8,
      paw: "point",
      mood: "smile",
    }) +
    sprig(41, 175, 0.54) +
    sparkle(203, 113, 6)
  )
}

function nothingHere() {
  return (
    shadow(121, 184, 103) +
    at(
      159,
      133,
      path("M-33 0 3-11 40 1 6 17Z", dark) +
        path("M-33 1v32l38 15 35-15V1L5 17Z", mid) +
        path("M5 17v31L-33 33V1Z", silver) +
        path(
          "M-33 0-45-13-9-22 3-11Zm73 1 14-12-36-13L3-11ZM5 17 17-1l37-10-14 12-35 16ZM5 17l-14 12-35-15L-33 0Z",
          paper,
        ) +
        path("M15 29l13-5", "none", dark, 2),
    ) +
    rabbit(78, 112, {
      pose: "crouch",
      size: 0.84,
      angle: "drooped",
      tilt: 10,
      paw: "point",
      expression: "curious",
    }) +
    sprig(30, 178, 0.54) +
    sparkle(175, 83, 7) +
    sparkle(201, 93, 4, quiet)
  )
}

function genericEmpty() {
  return (
    shadow(124, 177, 91) +
    speech(149, 89, 50, true) +
    sprig(191, 173, 0.59, true) +
    rabbit(104, 126, {
      pose: "rest",
      angle: "swept",
      tilt: 15,
      paw: "stretch",
      expression: "closed",
      mood: "sleep",
      size: 0.87,
    }) +
    sprig(47, 172, 0.47)
  )
}

export const emptyArt = {
  "no-search-results": search,
  "no-bookmarks": bookmarks,
  "no-discussions": discussions,
  "no-notifications": notifications,
  "no-notes": notes,
  "no-progress": progress,
  "no-achievements": achievements,
  "nothing-here": nothingHere,
  "generic-empty": genericEmpty,
}
