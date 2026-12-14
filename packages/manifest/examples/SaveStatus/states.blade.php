<x-artisanpack-save-status />
<x-artisanpack-save-status status="saving" />
<x-artisanpack-save-status status="saved" :saved-at="now()->subMinutes( 2 )" />
<x-artisanpack-save-status status="offline" :queued="3" />
<x-artisanpack-save-status status="error" />
<x-artisanpack-save-status status="conflict" />
