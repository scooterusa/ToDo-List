import {ListItem, VerticalList} from '@wearables-ui-toolkit/mrbd';
import {useNavigate, useParams} from 'react-router-dom';
import {toggleItem, visibleCategories, visibleItems} from '../core';
import {useSnap} from '../hooks';
import {DockedPage, EmptyScroll, MissingPage} from './Shared';

export function CategoryPage() {
  const {cid} = useParams();
  const {doc} = useSnap();
  const navigate = useNavigate();
  const cat = visibleCategories(doc).find(c => c.id === cid);
  if (!cat) return <MissingPage />;
  const items = visibleItems(cat);
  const actions = [
    {title: 'Add task', onClick: () => navigate(`/c/${cat.id}/add`)},
    {title: 'Delete', onClick: () => navigate(`/c/${cat.id}/delete`), disabled: items.length === 0},
    {title: 'Help', onClick: () => navigate('/help')},
  ];

  return (
    <DockedPage header={cat.name} actions={actions}>
      {items.length === 0 ? (
        <EmptyScroll label="No tasks" message="No tasks yet." />
      ) : (
        <VerticalList insetForHeader ariaLabel={cat.name}>
          {items.map(i => (
            <ListItem
              key={i.id}
              title={i.text}
              showSwitch
              checked={i.done}
              onCheckedChange={() => toggleItem(cat.id, i.id)}
            />
          ))}
        </VerticalList>
      )}
    </DockedPage>
  );
}
