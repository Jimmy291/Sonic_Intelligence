import dotenv from 'dotenv';
dotenv.config();

async function testKey() {
  const key = process.env.BUILT_IN_FORGE_API_KEY;
  console.log('Testing key:', key?.substring(0, 15) + '...');
  
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${key}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: 'hello' }]
    })
  });

  if (response.ok) {
    console.log('Key is VALID');
    const data = await response.json();
    console.log('Response:', data.choices[0].message.content);
  } else {
    console.log('Key is INVALID');
    const error = await response.text();
    console.log('Error:', error);
  }
}

testKey();
