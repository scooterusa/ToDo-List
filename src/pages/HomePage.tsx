import {ListItem, VerticalList} from '@wearables-ui-toolkit/mrbd';
import {useNavigate} from 'react-router-dom';
import {visibleCategories, visibleItems} from '../core';
import {useSnap} from '../hooks';
import {DockedPage, EmptyScroll} from './Shared';

export function HomePage() {
  const {doc} = useSnap();
  const navigate = useNavigate();
  const cats = visibleCategories(doc);
  const actions = [
    {title: 'Add list', onClick: () => navigate('/add')},
    {title: 'Delete', onClick: () => navigate('/delete'), disabled: cats.length === 0},
    {title: 'Help', onClick: () => navigate('/help')},
  ];

  return (
    <DockedPage header="To-Do Lists" actions={actions}>
      {cats.length === 0 ? (
        <EmptyScroll label="No lists" message="No lists yet." />
      ) : (
        <VerticalList insetForHeader ariaLabel="Lists">
          {cats.map(c => {
            const items = visibleItems(c);
            const open = items.filter(i => !i.done).length;
            return (
              <ListItem
                key={c.id}
                title={c.name}
                subtitle={items.length === 0 ? 'Empty' : open === 0 ? 'All done' : `${open} open`}
                onClick={() => navigate(`/c/${c.id}`)}
              />
            );
          })}
        </VerticalList>
      )}
    </DockedPage>
  );
}
