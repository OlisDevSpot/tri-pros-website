'use client'

import { useMutation } from '@tanstack/react-query'
import { Loader2Icon } from 'lucide-react'
import { useState } from 'react'

import { OFFICE_TV_CODE_LENGTH, OFFICE_TV_CODE_PATTERN } from '@/features/agent-settings/constants/office-tv-code'
import { Button } from '@/shared/components/ui/button'
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from '@/shared/components/ui/input-otp'
import { Label } from '@/shared/components/ui/label'
import { normalizeUserCode } from '@/shared/domains/office-tv/lib/normalize-user-code'
import { useTRPC } from '@/trpc/helpers'

interface PairOfficeTvFormProps {
  initialCode: string
  onPaired: (pairedAt: number) => void
}

export function PairOfficeTvForm({ initialCode, onPaired }: PairOfficeTvFormProps) {
  const trpc = useTRPC()
  const [code, setCode] = useState(() => normalizeUserCode(initialCode).slice(0, OFFICE_TV_CODE_LENGTH))
  const [paired, setPaired] = useState(false)

  const pair = useMutation(
    trpc.officeTvsRouter.pair.mutationOptions({
      onMutate: () => setPaired(false),
      onSuccess: () => {
        setPaired(true)
        setCode('')
        onPaired(Date.now())
      },
    }),
  )

  const complete = code.length === OFFICE_TV_CODE_LENGTH

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (complete && !pair.isPending) {
          pair.mutate({ userCode: code })
        }
      }}
    >
      <Label htmlFor="office-tv-code">Pair a TV</Label>
      <p className="text-xs text-muted-foreground">
        Open the Office TV page on the TV and enter the code it shows.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <InputOTP
          id="office-tv-code"
          maxLength={OFFICE_TV_CODE_LENGTH}
          pattern={OFFICE_TV_CODE_PATTERN}
          // input-otp defaults to a numeric keypad; TV codes are letters and digits.
          inputMode="text"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          pasteTransformer={normalizeUserCode}
          value={code}
          onChange={(value) => {
            setCode(value.toUpperCase())
            setPaired(false)
            pair.reset()
          }}
          disabled={pair.isPending}
          aria-invalid={pair.isError}
          containerClassName="w-fit"
        >
          <InputOTPGroup>
            {[0, 1, 2, 3].map(i => <InputOTPSlot key={i} index={i} />)}
          </InputOTPGroup>
          <InputOTPSeparator />
          <InputOTPGroup>
            {[4, 5, 6, 7].map(i => <InputOTPSlot key={i} index={i} />)}
          </InputOTPGroup>
        </InputOTP>
        <Button type="submit" disabled={!complete || pair.isPending}>
          {pair.isPending && <Loader2Icon className="size-4 animate-spin" />}
          Pair
        </Button>
      </div>
      {pair.isError && (
        <p role="alert" className="text-sm text-destructive-text">{pair.error.message}</p>
      )}
      {paired && (
        <p role="status" className="text-sm text-status-success-fg">
          Paired. The TV switches over within a few seconds
        </p>
      )}
    </form>
  )
}
