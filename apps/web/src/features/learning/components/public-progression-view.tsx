"use client"

import type { PublicProgressionProfile } from "@rabit/progression"
import { AchievementBadge, Button, LevelEmblem } from "@rabit/ui"
import type { IconName } from "@rabit/ui/icons"
import Link from "next/link"
import { RabitBrand } from "@/components/brand"

export function PublicProgressionView({
  profile,
}: {
  profile: PublicProgressionProfile
}) {
  return (
    <div className="rabit-app-shell" style={{ minHeight: "100dvh", padding: "1.25rem" }}>
      <div style={{ maxWidth: "880px", margin: "0 auto", width: "100%" }} className="rabit-ws-stack">
        <div className="rabit-learn-public-top">
          <RabitBrand home />
          <Link href="/learning">
            <Button size="sm" variant="outline">
              Open Rabit Learning
            </Button>
          </Link>
        </div>

        <div className="rabit-ws-bevel">
          <div className="rabit-ws-bevel-inner rabit-learn-hero">
            {profile.level !== null && (
              <LevelEmblem
                level={profile.level}
                rank={profile.rankName ?? undefined}
                variant={profile.emblemVariant ?? "foundation"}
                size={96}
              />
            )}
            <div className="rabit-learn-hero-body">
              <span className="rabit-ws-kicker">
                Public progression profile · @{profile.username}
              </span>
              <h1 className="rabit-ws-title">{profile.displayName}</h1>
              {profile.bio && (
                <p className="rabit-ws-subtitle" style={{ marginTop: "0.25rem" }}>
                  {profile.bio}
                </p>
              )}
              <div
                className="rabit-ws-pill-row"
                style={{ marginTop: "0.65rem", justifyContent: "inherit" }}
              >
                {profile.level !== null && (
                  <span className="rabit-ws-pill">Level {profile.level}</span>
                )}
                {profile.rankName && (
                  <span className="rabit-ws-pill">{profile.rankName}</span>
                )}
                {profile.currentStreak !== null && (
                  <span className="rabit-ws-pill">
                    {profile.currentStreak}d current streak · Best {profile.longestStreak ?? 0}d
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {profile.showcasedAchievements.length > 0 && (
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner rabit-ws-stack">
              <h2 className="rabit-ws-section-title">Showcased achievements</h2>
              <div className="rabit-ach-grid">
                {profile.showcasedAchievements.map((ach) => (
                  <div key={ach.key} className="rabit-ach-card" data-unlocked="true">
                    <AchievementBadge
                      emblemKey={ach.emblemKey}
                      iconName={(ach.iconKey as IconName) || "award"}
                      rarity={ach.rarity}
                      state="unlocked"
                      size={48}
                    />
                    <div>
                      <span className="rabit-ws-pill">{ach.rarity}</span>
                      <strong style={{ display: "block", marginTop: "0.25rem" }}>
                        {ach.name}
                      </strong>
                      <p className="rabit-ws-subtitle">{ach.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {profile.completedRoadmaps.length > 0 && (
          <div className="rabit-ws-bevel">
            <div className="rabit-ws-bevel-inner rabit-ws-stack">
              <h2 className="rabit-ws-section-title">Completed Rabit roadmaps</h2>
              <p className="rabit-ws-subtitle">
                Completion records reflect self-directed study of published Rabit guides (non-accredited).
              </p>
              <div className="rabit-ws-list">
                {profile.completedRoadmaps.map((rm) => (
                  <div key={rm.id} className="rabit-ws-row-card">
                    <strong>{rm.title}</strong>
                    <span className="rabit-ws-pill">
                      {new Date(rm.completedAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
