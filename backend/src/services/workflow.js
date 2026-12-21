export const statuses=['OPEN','ASSIGNED','IN_PROGRESS','RESOLVED','CLOSED'];
export const priorities=['Critical','High','Medium','Low'];
export const categories=['Website','API','Database','Network','Authentication','Hardware','Software','Other'];
export function transitionAllowed(current,next,role,isOwner,isAssignee,notes='') {
 return (current==='ASSIGNED' && next==='IN_PROGRESS' && role==='engineer' && isAssignee) || (current==='IN_PROGRESS' && next==='RESOLVED' && role==='engineer' && isAssignee && !!notes.trim()) || (current==='RESOLVED' && next==='CLOSED' && (role==='admin'||(role==='employee'&&isOwner)));
}
