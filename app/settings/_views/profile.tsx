"use client"

import * as React from "react"
import { motion } from "framer-motion"
import { Building2, LogOut, TriangleAlert, Trash2, Upload, User } from "lucide-react"

import { Avatar, AvatarInitials } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field, Section } from "@/components/ui/section"
import { CURRENT_USER } from "@/lib/data/user-mock"
import { usePreferences } from "@/lib/preferences"

import { SettingsPageHeader, SettingsPageShell } from "./_page-header"

const MAX_AVATAR_BYTES = 2 * 1024 * 1024 // 2MB

export function ProfileTab() {
  const { avatarImage, setAvatarImage } = usePreferences()
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const [uploadError, setUploadError] = React.useState<string | null>(null)

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    if (!file.type.startsWith("image/")) {
      setUploadError("Please choose an image file (PNG, JPG, GIF, or WebP).")
      return
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setUploadError("Image must be under 2 MB.")
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setUploadError(null)
      setAvatarImage(typeof reader.result === "string" ? reader.result : null)
    }
    reader.onerror = () => setUploadError("Couldn't read that file. Try another image.")
    reader.readAsDataURL(file)
  }

  return (
    <SettingsPageShell>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      >
        <SettingsPageHeader
          title="Profile"
          description="How you appear to teammates across Mason"
        />

        <div className="space-y-6">
          <Section
            icon={User}
            title="Identity"
            description="Your name, contact, and basic details"
            action={
              <Button variant="secondary" size="sm">
                Save changes
              </Button>
            }
          >
            <Field label="Picture">
              <div className="flex items-center gap-3">
                <Avatar size="default" image={avatarImage} alt={CURRENT_USER.name}>
                  <AvatarInitials name={CURRENT_USER.name} />
                </Avatar>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFile}
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="size-4" />
                  {avatarImage ? "Replace" : "Upload"}
                </Button>
                {avatarImage && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setAvatarImage(null)
                      setUploadError(null)
                    }}
                  >
                    <Trash2 className="size-4" />
                    Remove
                  </Button>
                )}
                <span className="text-xs text-muted-foreground">
                  {uploadError ?? "PNG, JPG, GIF, or WebP. Max 2 MB."}
                </span>
              </div>
            </Field>
            <Field label="Name">
              <Input defaultValue={CURRENT_USER.name} className="h-7 w-64 text-sm" />
            </Field>
            <Field label="Email">
              <Input
                type="email"
                defaultValue={CURRENT_USER.email}
                className="h-7 w-64 text-sm"
              />
            </Field>
            <Field label="Timezone">
              <Input
                defaultValue={CURRENT_USER.timezone}
                className="h-7 w-64 text-sm"
              />
            </Field>
            <Field label="Joined">
              <span className="text-sm text-muted-foreground">
                {CURRENT_USER.joinedAt}
              </span>
            </Field>
          </Section>

          <Section
            icon={Building2}
            title="Workspace"
            description="The Mason workspace this account belongs to"
          >
            <Field label="Workspace name">
              <span className="text-sm">{CURRENT_USER.workspaceName}</span>
            </Field>
            <Field label="Your role">
              <span className="text-sm">{CURRENT_USER.role}</span>
            </Field>
            <Field label="Plan">
              <span className="text-sm">{CURRENT_USER.plan}</span>
            </Field>
          </Section>

          <Section
            icon={TriangleAlert}
            title="Leave workspace"
            description="You'll lose access to all apps and AWS accounts under Davi."
            action={
              <Button variant="destructive" size="sm">
                <LogOut className="size-4" />
                Leave
              </Button>
            }
          >
            <p className="text-sm text-muted-foreground">
              An owner can re-invite you anytime. Your in-flight changes will be cancelled.
            </p>
          </Section>
        </div>
      </motion.div>
    </SettingsPageShell>
  )
}
