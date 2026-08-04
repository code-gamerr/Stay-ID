import { PageHeader } from '../../../components/layout/PageHeader';
import { SubOwnerManagePanel } from '../../../components/owner/SubOwnerManagePanel';
import {
  createOwnerSubOwner,
  fetchOwnerSubOwnerModules,
  fetchOwnerSubOwners,
  fetchProperties,
  updateOwnerSubOwner,
} from '../../../api/queries';

const subOwnerApi = {
  list: fetchOwnerSubOwners,
  listModules: fetchOwnerSubOwnerModules,
  listProperties: async () => {
    const rows = await fetchProperties();
    return rows.map((p) => ({ propertyId: p.propertyId, propertyName: p.propertyName }));
  },
  create: createOwnerSubOwner,
  update: updateOwnerSubOwner,
};

export function OwnerSubOwnersPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Sub-owners"
        description="Add team members with their own login and choose which sections they can see."
      />
      <SubOwnerManagePanel
        api={subOwnerApi}
        queryKey={['owner-sub-owners']}
      />
    </div>
  );
}
