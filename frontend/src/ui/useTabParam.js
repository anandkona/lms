import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

/* Tab state that also follows ?tab=… in the URL, so side-menu sub items can open a given tab. */
export function useTabParam(initial, key = 'tab') {
  const [qs] = useSearchParams();
  const want = qs.get(key);
  const [tab, setTab] = useState(want || initial);
  useEffect(() => { if (want) setTab(want); }, [want]);
  return [tab, setTab];
}
