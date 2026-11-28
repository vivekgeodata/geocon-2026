"use client";

import React from "react";
import {
  StructuredAbstractForm,
  type AbstractRecordInput,
  type ProfilePrefillData,
} from "@/components/dashboard/StructuredAbstractForm";

export type AbstractRecord = AbstractRecordInput;

export function AbstractForm({
  profile,
  abstract,
  locked = false,
  deadlineIso,
  onSaved,
}: {
  profile: ProfilePrefillData;
  abstract: AbstractRecordInput | null;
  locked?: boolean;
  deadlineIso: string;
  onSaved: () => Promise<void>;
}) {
  return (
    <StructuredAbstractForm
      formMode="user"
      profile={profile}
      abstract={abstract}
      locked={locked}
      deadlineIso={deadlineIso}
      submitUrl="/api/user/abstract"
      submitMethod="POST"
      onSaved={onSaved}
    />
  );
}
