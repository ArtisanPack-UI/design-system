import { Avatar, Badge, Button, PageHeader } from '@artisanpack-ui/react';

export default function MediaExample() {
  return (
    <PageHeader
      title="Olivia Rhye"
      description="olivia@example.com"
      meta={
        <>
          <Badge color="success">Active</Badge>
          Customer since March 2024
        </>
      }
      media={<Avatar initials="OR" />}
      actions={
        <>
          <Button variant="outline" color="neutral" size="sm" leadingIcon="mail">
            Email
          </Button>
          <Button size="sm">Edit customer</Button>
        </>
      }
    />
  );
}
