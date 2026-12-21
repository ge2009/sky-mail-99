"""Room contract tests. All data stays in a fresh temporary directory."""
import json
import secrets
import sqlite3
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

import server


def product(q):
    return q // 10 * (q % 10)


class RoomTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        server_db = patch.object(server, 'DB', str(Path(tmp.name) / 'test.db'))
        server_db.start()
        self.addCleanup(server_db.stop)
        self.time = 10_000_000
        clock = patch.object(server, 'clock', lambda: self.time)
        clock.start()
        self.addCleanup(clock.stop)
        self.users = [secrets.token_hex(24) for _ in range(3)]
        server.init()

    def call(self, who, action='state', **values):
        body = dict(player=self.users[who], code=getattr(self, 'code', None))
        return server.play(action, {**body, **values})

    def create(self, mode='relay', size=5):
        room = self.call(0, 'create', mode=mode, size=size, mail=12, stamps=3, name='小飞侠', avatar='peppa')
        self.code = room['code']
        self.assertEqual(len(self.code), 6)
        return room

    def rejected(self, status, *args, **kwargs):
        with self.assertRaises(ValueError) as err:
            self.call(*args, **kwargs)
        self.assertEqual(err.exception.args[0], status)

    def run_round(self, who, delay=1000, skip_first=False):
        room = self.call(who)
        seen = []
        for idx in range(room['total']):
            self.assertNotIn('ids', room)
            seen.append(room['question'])
            self.time += delay
            answer = None if skip_first and not idx else product(seen[-1])
            room = self.call(who, 'answer', index=idx, answer=answer)
        return seen, room

    def test_relay_timing_and_grading(self):
        room = self.create()
        self.assertNotIn('question', room)
        start = self.call(0, 'start')
        self.assertNotIn('question', start)
        self.rejected(409, 0, 'answer', index=0, answer=5)
        self.time += 3000
        first, waiting = self.run_round(0, delay=843, skip_first=True)
        self.assertFalse(waiting['complete'])
        self.assertNotIn('ids', waiting)
        self.assertEqual(waiting['players'][0]['right'], 4)
        self.time += 8 * 3600_000
        joined = self.call(1, 'join', mail=37, stamps=7)
        self.assertNotIn('right', joined['players'][0])
        self.assertNotIn('answers', joined['players'][0])
        self.assertNotIn('question', joined)
        self.call(1, 'start')
        self.time += 3000
        second, report = self.run_round(1, delay=1250)
        self.assertTrue(report['complete'])
        self.assertEqual(first, second)
        self.assertEqual(first, report['ids'])
        self.assertEqual([{k:v for k,v in p.items() if k!='online'} for p in report['players']], [{k:v for k,v in p.items() if k!='online'} for p in self.call(0)['players']])
        a, b = report['players']
        self.assertEqual((a['time'], b['time']), (5*843, 5*1250))
        self.assertEqual(a['splits'], [843]*5)
        self.assertEqual((a['right'], b['right']), (4, 5))
        self.assertEqual((a['mail'], b['stamps']), (12, 7))
        self.assertIsNone(a['answers'][0])

    def test_shared_countdown_cancel_and_stale_ready(self):
        self.create(mode='live')
        self.assertEqual(self.call(0, 'start')['players'][0]['start'], 0)
        self.call(1, 'join')
        self.assertFalse(self.call(0, 'cancel')['players'][0]['ready'])
        self.call(0, 'start')
        self.time += 16_000
        wait = self.call(1, 'start')
        self.assertFalse(wait['players'][0]['ready'])
        self.assertEqual(wait['players'][1]['start'], 0)
        self.time += 620
        together = self.call(0, 'start')
        self.assertEqual([p['start'] for p in together['players']], [self.time+3000]*2)
        self.time += 2999
        self.assertNotIn('question', self.call(1))
        self.time += 1
        self.assertEqual(self.call(0)['question'], self.call(1)['question'])

    def test_two_seats_and_resume(self):
        self.create()
        self.rejected(403, 1)
        self.assertEqual(self.call(1, 'join')['you'], 1)
        self.assertEqual(self.call(1, 'join')['you'], 1)
        self.rejected(409, 2, 'join')
        self.rejected(403, 2, 'start')
        self.call(0, 'start')
        self.time += 3600
        correct = product(self.call(0)['question'])
        self.call(0, 'answer', index=0, answer=correct)
        self.time += 1234
        again = self.call(0, 'answer', index=0, answer=0)
        self.assertEqual(again['players'][0]['done'], 1)
        server.init()
        self.assertEqual(self.call(0, 'join')['question'], again['question'])
        self.assertEqual(self.call(1)['players'][0]['done'], 1)
        self.rejected(400, 0, 'answer', index=2, answer=5)
        self.rejected(400, 0, 'answer', index=1, answer=True)
        self.rejected(400, 0, 'answer', index=1, answer=100)

    def test_concurrent_join(self):
        self.create()
        def attempt(i):
            try:
                return self.call(i, 'join')['you']
            except ValueError as e:
                return e.args[0]
        with ThreadPoolExecutor(max_workers=2) as pool:
            self.assertEqual(sorted(pool.map(attempt, (1, 2))), [1, 409])
        self.assertEqual(len(self.call(0)['players']), 2)
        self.assertEqual(self.call(0)['players'][0]['name'], '小飞侠')

    def test_all_questions_and_limits(self):
        self.rejected(400, 0, 'create', mode='relay', size=46)
        self.rejected(400, 0, 'create', mode='single', size=10)
        self.rejected(400, 0, 'create', player='bad', mode='live', size=5)
        for n in [5, 10, 20, 45]:
            self.create(size=n)
            self.call(0, 'start')
            self.time += 3000
            questions, state = self.run_round(0)
            self.assertEqual(len(set(questions)), n)
            self.assertTrue(all(1 <= q//10 <= q%10 <= 9 for q in questions))
            self.assertEqual(state['players'][0]['right'], n)

    def test_privacy_and_expiration(self):
        room = self.create()
        self.assertNotIn('token', json.dumps(room))
        with closing(sqlite3.connect(server.DB)) as db:
            record = db.execute('SELECT data FROM rooms').fetchone()[0]
            self.assertNotIn(self.users[0], record)
            self.assertIn('\\u5c0f\\u98de\\u4fa0', record)
            self.assertIn('peppa', record)
            self.assertIsNotNone(db.execute('SELECT name FROM user_profiles').fetchone())
        self.time += 48 * 3600_000
        self.rejected(404, 0)
        self.rejected(404, 1, 'join')


if __name__ == '__main__':
    unittest.main()
