// Example emails used by the tests and test cases. All are invented; no real people.
const JAMES=`Hi James,

It was lovely speaking with you earlier today. Thank you for taking the time to walk me through your concerns.

I just wanted to share a quick summary of what we discussed and outline the next steps.

We spoke about your recent difficulties with sleep, particularly around falling asleep and waking up during the night. We also discussed how your current work schedule and evening routine might be contributing to this.

As discussed, I would suggest the following:

- Maintain a consistent bedtime throughout the week.
- Avoid caffeine in the late afternoon and evening.
- Keep a simple sleep diary for the next two weeks.

I would also like to schedule a follow-up appointment in two weeks to see how things are progressing and discuss any further changes we might need to make.

In the meantime, please feel free to reach out if you have any questions or concerns.

Looking forward to hearing from you.

Best regards,
Dr. Rivera`
const SARAH=`Hi Sarah,

It was lovely speaking with you earlier today. Thank you for taking the time to walk me through your concerns.

I just wanted to share a quick summary of what we discussed and outline the next steps.

We spoke about your recent discomfort in your right knee, particularly around climbing stairs and walking for longer periods. We also discussed how your current exercise routine and daily activities might be contributing to this.

As discussed, I would suggest the following:

- Avoid activities that aggravate the discomfort.
- Maintain a gentle routine of comfortable movement.
- Keep a simple record of your symptoms for the next two weeks.

I would also like to schedule a follow-up appointment in two weeks to see how things are progressing and discuss any further changes we might need to make.

In the meantime, please feel free to reach out if you have any questions or concerns.

Looking forward to hearing from you.

Best regards,
Dr. Rivera`
const DEAR=`Dear James,

Following today's consultation, I've put together a few recommendations to help address the sleep issues you've been experiencing.

The main priority here is consistency. Your body's internal clock responds well to predictable routines, so try going to bed and getting up at roughly the same time every day (yes, even on weekends!).

One other thing worth paying attention to is caffeine. That late-afternoon coffee could be doing more harm than you realise. Try cutting it out after lunch and see whether you notice a difference.

I'd be interested to understand how often you're waking up overnight, too. Nothing elaborate is needed — just jot down when you go to bed, when you wake up and how rested you feel the following morning.

Let's catch up in a fortnight and review what's working. There's no expectation that everything will improve overnight, so don't worry if progress feels slow.

Any questions? Just drop me a message.

Take care,
Dr. Rivera`
const SHOUT=`Hi James,

It was lovely speaking with you earlier today. Thank you for taking the time to walk me through your concerns!!!!!!!

I would also like to schedule a follow-up appointment in two weeks to see how things are progressing and discuss any further changes we might need to make.

In the meantime, please feel free to reach out if you have any questions or concerns. NOW DO IT`
const CASUAL=`hey james!! quick one — sleep stuff from earlier: same bedtime every night, no coffee after lunch, and jot down how you sleep for 2 weeks. ping me if anything's weird. catch you in a fortnight :)`
const LEGAL=`This Agreement shall be governed by and construed in accordance with the laws of the State of New York, without regard to its conflict of laws principles. Any dispute arising out of or relating to this Agreement shall be resolved exclusively in the state or federal courts located in New York County, and each party hereby irrevocably submits to the personal jurisdiction of such courts. Neither party may assign this Agreement without the prior written consent of the other party, which consent shall not be unreasonably withheld. If any provision of this Agreement is held to be invalid or unenforceable, the remaining provisions shall continue in full force and effect.`
const CODE=`function fetchUser(id) {
  return fetch('/api/users/' + id)
    .then(res => res.json())
    .then(data => { cache[id] = data; return data; })
    .catch(err => console.error(err));
}
const users = ids.map(fetchUser);
Promise.all(users).then(render);`
const LOREM=`Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.`
const NEWS=`🔥 BLACK FRIDAY IS HERE 🔥

Up to 70% OFF everything. Yes, EVERYTHING.

Shop now >> www.example-store.com/sale

Free shipping on orders over $50 | Ends Sunday midnight | Use code BF70 at checkout

Unsubscribe | Privacy policy | View in browser`
const OKAFOR="Hi Ines,\n\nThank you for coming in today and for explaining everything so clearly.\n\nHere is a brief summary of what we covered today.\n\nWe discussed your lingering cough, especially a cough for five weeks since a cold, worse at night. We also discussed how a recent viral infection might be playing a part.\n\nHere is what I would recommend for now:\n\n- Try honey in warm drinks.\n- Raise the head of your bed slightly.\n- Avoid smoky or dusty places.\n\nI would like to schedule a follow-up appointment in three weeks to see how things are going.\n\nPlease feel free to get in touch if you have any questions in the meantime.\n\nKind regards,\nDr. Okafor"
const OTHERDOC="Dear Daniel,\n\nWe spoke about your anxiety, particularly worry most days and a racing heart at times. We also discussed how pressure at work over the past few months might be playing a part.\n\nAs discussed, I would suggest the following:\n\n1. Try the breathing exercise twice a day.\n2. Keep up regular exercise.\n3. Cut down on caffeine.\n4. Look at the self-referral talking therapy service.\n5. Write down what triggers the worst moments.\n\nPlease book a follow-up appointment in three weeks so that we can review your progress.\n\nKind regards,\nDr. Lindqvist"
module.exports={JAMES,SARAH,DEAR,SHOUT,CASUAL,LEGAL,CODE,LOREM,NEWS,OKAFOR,OTHERDOC}
